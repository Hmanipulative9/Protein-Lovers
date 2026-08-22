'use client';

import React, { useState } from 'react';
import { supabase, isMockMode } from '@/lib/supabase';
import { toBanglaDigits, toEnglishDigits } from '@/lib/utils';
import { ArrowLeft, Camera, Loader2, Trash } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Cropper from 'react-easy-crop';
import { getCroppedImg } from '@/lib/crop-image';

export default function AddFishPage() {
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [weightGm, setWeightGm] = useState('');
  const [note, setNote] = useState('');
  
  // File states
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  
  const [additionalFiles, setAdditionalFiles] = useState<File[]>([]);
  const [additionalPreviews, setAdditionalPreviews] = useState<string[]>([]);
  
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreview, setVideoPreview] = useState<string | null>(null);
  
  // Cropper states
  const [cropImageSrc, setCropImageSrc] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<any>(null);
  const [showCropper, setShowCropper] = useState(false);
  const [croppingFile, setCroppingFile] = useState<File | null>(null);
  
  const [isSaving, setIsSaving] = useState(false);
  const router = useRouter();

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setCroppingFile(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setCropImageSrc(reader.result as string);
      setShowCropper(true);
      setZoom(1);
      setCrop({ x: 0, y: 0 });
    };
    reader.readAsDataURL(file);
    // Reset file input value so same file can be re-selected if cancelled
    e.target.value = '';
  };

  const onCropComplete = (croppedArea: any, croppedAreaPixels: any) => {
    setCroppedAreaPixels(croppedAreaPixels);
  };

  const handleSaveCrop = async () => {
    if (!cropImageSrc || !croppedAreaPixels || !croppingFile) return;
    try {
      const croppedBlob = await getCroppedImg(cropImageSrc, croppedAreaPixels);
      const croppedFile = new File([croppedBlob], croppingFile.name, {
        type: 'image/jpeg'
      });

      setImageFile(croppedFile);
      const croppedUrl = URL.createObjectURL(croppedBlob);
      setImagePreview(croppedUrl);

      setShowCropper(false);
      setCropImageSrc(null);
      setCroppingFile(null);
    } catch (e) {
      console.error('Failed to crop image:', e);
      alert('ছবি ক্রপ করতে ব্যর্থ হয়েছে। দয়া করে আবার চেষ্টা করুন।');
    }
  };

  const handleCancelCrop = () => {
    setShowCropper(false);
    setCropImageSrc(null);
    setCroppingFile(null);
  };

  const handleAdditionalImagesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    const filesArr = Array.from(files);
    setAdditionalFiles((prev) => [...prev, ...filesArr]);

    filesArr.forEach((file) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setAdditionalPreviews((prev) => [...prev, reader.result as string]);
      };
      reader.readAsDataURL(file);
    });
  };

  const removeAdditionalImage = (index: number) => {
    setAdditionalFiles((prev) => prev.filter((_, i) => i !== index));
    setAdditionalPreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const handleVideoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Warn if file is too large (max 15MB to prevent storage failures)
    if (file.size > 15 * 1024 * 1024) {
      alert('ভিডিও ফাইলের সাইজ ১৫ মেগাবাইটের কম হতে হবে।');
      return;
    }

    setVideoFile(file);
    const videoUrl = URL.createObjectURL(file);
    setVideoPreview(videoUrl);
  };

  const removeVideo = () => {
    setVideoFile(null);
    setVideoPreview(null);
  };

  // Client-side image compression
  const compressImage = (file: File): Promise<Blob> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target?.result as string;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 600;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_WIDTH) {
              width *= MAX_WIDTH / height;
              height = MAX_WIDTH;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);

          canvas.toBlob(
            (blob) => {
              if (blob) {
                resolve(blob);
              } else {
                resolve(file);
              }
            },
            'image/jpeg',
            0.65
          );
        };
      };
    });
  };

  const blobToBase64 = (blob: Blob): Promise<string> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.readAsDataURL(blob);
    });
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();

    const cleanPrice = toEnglishDigits(price).trim();
    const cleanKg = toEnglishDigits(weightKg).trim();
    const cleanGm = toEnglishDigits(weightGm).trim();

    if (!name) {
      alert('অনুগ্রহ করে মাছের নাম টাইপ করুন।');
      return;
    }
    if (!cleanPrice || isNaN(parseFloat(cleanPrice))) {
      alert('অনুগ্রহ করে সঠিক মূল্য প্রদান করুন (উদা: ১২০০)।');
      return;
    }
    if (!cleanKg && !cleanGm) {
      alert('অনুগ্রহ করে কেজি (KG) অথবা গ্রাম (GM) যেকোনো একটির ওজন টাইপ করুন।');
      return;
    }

    setIsSaving(true);

    try {
      let combinedWeight = '';
      if (cleanKg && cleanGm) {
        combinedWeight = `${toBanglaDigits(cleanKg)} কেজি ${toBanglaDigits(cleanGm)} গ্রাম`;
      } else if (cleanKg) {
        combinedWeight = `${toBanglaDigits(cleanKg)} কেজি`;
      } else {
        combinedWeight = `${toBanglaDigits(cleanGm)} গ্রাম`;
      }

      // 1. Process Primary Image
      let finalPhotoUrl = '/images/rui.jpg';
      if (imageFile) {
        try {
          const compressedBlob = await compressImage(imageFile);
          const base64Str = await blobToBase64(compressedBlob);

          if (isMockMode) {
            finalPhotoUrl = base64Str;
          } else {
            try {
              const fileExt = imageFile.name.split('.').pop() || 'jpg';
              const fileName = `${Math.random().toString(36).substring(2)}-${Date.now()}.${fileExt}`;
              const { error: uploadError } = await supabase.storage
                .from('fish-photos')
                .upload(fileName, compressedBlob, { contentType: 'image/jpeg' });

              if (uploadError) throw uploadError;

              const { data: { publicUrl } } = supabase.storage
                .from('fish-photos')
                .getPublicUrl(fileName);

              finalPhotoUrl = publicUrl;
            } catch (err) {
              console.warn('Storage upload failed, using small base64 fallback.', err);
              finalPhotoUrl = base64Str;
            }
          }
        } catch (err) {
          console.error(err);
        }
      }

      // 2. Process Additional Images
      const finalAdditionalPhotos: string[] = [];
      for (const file of additionalFiles) {
        try {
          const compressedBlob = await compressImage(file);
          const base64Str = await blobToBase64(compressedBlob);

          if (isMockMode) {
            finalAdditionalPhotos.push(base64Str);
          } else {
            try {
              const fileExt = file.name.split('.').pop() || 'jpg';
              const fileName = `${Math.random().toString(36).substring(2)}-${Date.now()}.${fileExt}`;
              const { error: uploadError } = await supabase.storage
                .from('fish-photos')
                .upload(fileName, compressedBlob, { contentType: 'image/jpeg' });

              if (uploadError) throw uploadError;

              const { data: { publicUrl } } = supabase.storage
                .from('fish-photos')
                .getPublicUrl(fileName);

              finalAdditionalPhotos.push(publicUrl);
            } catch (err) {
              console.warn('Additional storage upload failed, using base64.', err);
              finalAdditionalPhotos.push(base64Str);
            }
          }
        } catch (err) {
          console.error('Failed to compress additional image', err);
        }
      }

      // 3. Process Video File
      // Default fallback video URL (ocean background with fish)
      const DEFAULT_MOCK_VIDEO = 'https://assets.mixkit.co/videos/preview/mixkit-underwater-light-beams-and-fish-41589-large.mp4';
      let finalVideoUrl: string | null = null;

      if (videoFile) {
        if (isMockMode) {
          // Use Object URL for active demo session, fall back to default online video in storage
          finalVideoUrl = videoPreview || DEFAULT_MOCK_VIDEO;
        } else {
          try {
            const fileExt = videoFile.name.split('.').pop() || 'mp4';
            const fileName = `${Math.random().toString(36).substring(2)}-${Date.now()}.${fileExt}`;
            
            // Upload to same bucket
            const { error: uploadError } = await supabase.storage
              .from('fish-photos')
              .upload(fileName, videoFile, { contentType: videoFile.type || 'video/mp4' });

            if (uploadError) throw uploadError;

            const { data: { publicUrl } } = supabase.storage
              .from('fish-photos')
              .getPublicUrl(fileName);

            finalVideoUrl = publicUrl;
          } catch (err) {
            console.warn('Video database upload failed, using in-memory Object URL or online placeholder.', err);
            finalVideoUrl = videoPreview || DEFAULT_MOCK_VIDEO;
          }
        }
      }

      const newId = isMockMode ? `mock-${Date.now()}` : crypto.randomUUID();
      const newFish = {
        id: newId,
        name,
        price: parseFloat(cleanPrice),
        weight: combinedWeight,
        note: note ? note.trim() : null,
        photo_url: finalPhotoUrl,
        additional_photos: finalAdditionalPhotos,
        video_url: finalVideoUrl,
        in_stock: true,
        created_at: new Date().toISOString()
      };

      // Save to localStorage fallback
      try {
        const stored = localStorage.getItem('protin_lovers_local_fish');
        const list = stored ? JSON.parse(stored) : [];
        localStorage.setItem('protin_lovers_local_fish', JSON.stringify([newFish, ...list]));
      } catch (e) {
        console.error('Failed to save to localStorage:', e);
      }

      // Save to Supabase
      if (!isMockMode) {
        const { error: insertError } = await supabase
          .from('fish')
          .insert({
            id: newId,
            name,
            price: parseFloat(cleanPrice),
            weight: combinedWeight,
            note: note ? note.trim() : null,
            photo_url: finalPhotoUrl,
            additional_photos: finalAdditionalPhotos,
            video_url: finalVideoUrl,
            in_stock: true
          });

        if (insertError) throw insertError;
      }

      router.push('/admin/fish');
    } catch (err: any) {
      alert(err.message || 'নতুন মাছ যোগ করতে সমস্যা হয়েছে। দয়া করে আবার চেষ্টা করুন।');
      setIsSaving(false);
    }
  };

  const removeSelectedImage = () => {
    setImageFile(null);
    setImagePreview(null);
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: '#060913' }}>
      {/* Header */}
      <header className="header">
        <div className="container flex-between">
          <Link href="/admin/fish" className="logo">
            <span>প্রোটিন লাভার্স</span>
            <span style={{ fontSize: '12px', backgroundColor: 'var(--primary-glow)', color: 'var(--primary-color)', padding: '2px 8px', borderRadius: '4px', marginLeft: '6px' }}>অ্যাডমিন</span>
          </Link>
          
          <Link href="/admin/fish" className="btn btn-secondary btn-sm" style={{ gap: '4px' }}>
            <ArrowLeft size={16} />
            <span>ফিরে যান</span>
          </Link>
        </div>
      </header>

      {/* Form Content */}
      <main className="container flex-center" style={{ padding: '40px 20px 80px', flexGrow: 1 }}>
        <div className="admin-card" style={{ maxWidth: '500px', width: '100%', padding: '30px' }}>
          
          <h1 style={{ fontSize: '22px', marginBottom: '24px', borderBottom: '1px solid var(--border-color)', paddingBottom: '12px' }}>
            নতুন মাছ যোগ করুন
          </h1>

          <form onSubmit={handlePublish}>
            {/* Primary Photo */}
            <div className="form-group">
              <label className="form-label">মাছের মূল ছবি (Primary Photo)</label>
              {!imagePreview ? (
                <label className="file-upload-box flex-center" style={{ flexDirection: 'column', gap: '8px' }}>
                  <Camera size={28} color="var(--primary-color)" />
                  <span style={{ fontSize: '14px', fontWeight: 600 }}>মূল ছবি আপলোড করুন</span>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>ক্লিক করে গ্যালারি বা ক্যামেরা খুলুন</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    style={{ display: 'none' }}
                  />
                </label>
              ) : (
                <div className="img-preview-container">
                  <img src={imagePreview} alt="Preview" className="img-preview" />
                  <button
                    type="button"
                    className="img-preview-remove"
                    onClick={removeSelectedImage}
                    title="ছবি ডিলিট করুন"
                  >
                    <Trash size={16} />
                  </button>
                </div>
              )}
            </div>

            {/* Additional Photos */}
            <div className="form-group">
              <label className="form-label">অতিরিক্ত ছবিসমূহ (Multiple Images - ঐচ্ছিক)</label>
              <label className="file-upload-box flex-center" style={{ flexDirection: 'column', gap: '8px', padding: '20px', borderStyle: 'dashed' }}>
                <Camera size={24} color="var(--text-muted)" />
                <span style={{ fontSize: '13px', fontWeight: 600 }}>আরো ছবি যোগ করুন</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleAdditionalImagesChange}
                  style={{ display: 'none' }}
                />
              </label>
              
              {additionalPreviews.length > 0 && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px', marginTop: '12px' }}>
                  {additionalPreviews.map((preview, index) => (
                    <div key={index} style={{ position: 'relative', width: '100%', height: '80px', borderRadius: '6px', overflow: 'hidden', border: '1px solid var(--border-color)' }}>
                      <img src={preview} alt={`Preview ${index}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      <button
                        type="button"
                        onClick={() => removeAdditionalImage(index)}
                        style={{ position: 'absolute', top: '4px', right: '4px', backgroundColor: 'rgba(239, 68, 68, 0.9)', color: 'white', border: 'none', borderRadius: '50%', width: '20px', height: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontSize: '12px', lineHeight: 1 }}
                        title="ছবি বাদ দিন"
                      >
                        &times;
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Video Upload */}
            <div className="form-group">
              <label className="form-label">মাছের ভিডিও (Video - ঐচ্ছিক)</label>
              {!videoPreview ? (
                <label className="file-upload-box flex-center" style={{ flexDirection: 'column', gap: '8px', padding: '20px', borderStyle: 'dashed' }}>
                  <span style={{ fontSize: '20px' }}>🎥</span>
                  <span style={{ fontSize: '13px', fontWeight: 600 }}>ভিডিও ফাইল যোগ করুন (১৫ MB সর্বোচ্চ)</span>
                  <input
                    type="file"
                    accept="video/*"
                    onChange={handleVideoChange}
                    style={{ display: 'none' }}
                  />
                </label>
              ) : (
                <div style={{ position: 'relative', width: '100%', borderRadius: 'var(--radius-lg)', overflow: 'hidden', border: '1px solid var(--border-color)', marginTop: '10px' }}>
                  <video src={videoPreview} controls style={{ width: '100%', display: 'block', maxHeight: '200px', backgroundColor: '#000' }} />
                  <button
                    type="button"
                    onClick={removeVideo}
                    style={{ position: 'absolute', top: '10px', right: '10px', backgroundColor: 'rgba(239, 68, 68, 0.9)', color: 'white', border: 'none', borderRadius: '50%', width: '26px', height: '26px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontSize: '14px', fontWeight: 'bold' }}
                    title="ভিডিও বাদ দিন"
                  >
                    &times;
                  </button>
                </div>
              )}
            </div>

            {/* Inputs */}
            <div className="form-group">
              <label className="form-label" htmlFor="name">মাছের নাম</label>
              <input
                type="text"
                id="name"
                className="form-control"
                placeholder="উদা: পদ্মার রূপালি ইলিশ"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="price">মূল্য (টাকায় - বাংলা বা ইংরেজিতে)</label>
              <input
                type="text"
                id="price"
                className="form-control"
                placeholder="উদা: ১২০০"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                required
              />
            </div>

            {/* Structured Weight Inputs (KG & GM) */}
            <div className="form-group">
              <label className="form-label">ওজন নির্ধারণ করুন (KG এবং/অথবা GM - বাংলা বা ইংরেজিতে)</label>
              <div className="flex" style={{ gap: '16px' }}>
                <div style={{ flexGrow: 1 }}>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="কেজি (উদা: ৫)"
                    value={weightKg}
                    onChange={(e) => setWeightKg(e.target.value)}
                  />
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px', display: 'block' }}>কেজি (যেমন: ১, ৫)</span>
                </div>
                <div style={{ flexGrow: 1 }}>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="গ্রাম (উদা: ৫০০)"
                    value={weightGm}
                    onChange={(e) => setWeightGm(e.target.value)}
                  />
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px', display: 'block' }}>গ্রাম (যেমন: ২৫০, ৫০০)</span>
                </div>
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: '28px' }}>
              <label className="form-label" htmlFor="note">বিশেষ দ্রষ্টব্য (Note - ঐচ্ছিক)</label>
              <input
                type="text"
                id="note"
                className="form-control"
                placeholder="উদা: তাজা নদীর মাছ / ফরমালিন মুক্ত"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>

            <button
              type="submit"
              className="btn btn-accent btn-full"
              style={{ padding: '12px', fontSize: '15px' }}
              disabled={isSaving}
            >
              {isSaving ? (
                <>
                  <Loader2 className="animate-spin" size={18} />
                  <span>তালিকায় যোগ হচ্ছে...</span>
                </>
              ) : (
                <span>মাছের তথ্য পাবলিশ করুন</span>
              )}
            </button>

          </form>

        </div>
      </main>

      {/* Footer */}
      <footer className="footer">
        <div className="container">
          <p>© {new Date().getFullYear()} প্রোটিন লাভার্স - সকল স্বত্ব সংরক্ষিত।</p>
        </div>
      </footer>

      {/* Cropper Modal Overlay */}
      {showCropper && cropImageSrc && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(5, 8, 16, 0.95)',
          zIndex: 9999,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}>
          <div style={{
            width: '100%',
            maxWidth: '480px',
            backgroundColor: '#0f172a',
            borderRadius: 'var(--radius-lg)',
            border: '1px solid var(--border-color)',
            overflow: 'hidden',
            boxShadow: 'var(--shadow-lg)',
            display: 'flex',
            flexDirection: 'column'
          }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontWeight: 700, fontSize: '16px', color: 'var(--text-white)' }}>ছবিটি ক্রপ করুন (১:১ স্কয়ার)</span>
            </div>
            
            <div style={{ position: 'relative', width: '100%', height: '320px', backgroundColor: '#000' }}>
              <Cropper
                image={cropImageSrc}
                crop={crop}
                zoom={zoom}
                aspect={1}
                onCropChange={setCrop}
                onCropComplete={onCropComplete}
                onZoomChange={setZoom}
              />
            </div>
            
            {/* Controls */}
            <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {/* Zoom Slider */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: 'var(--text-muted)' }}>
                  <span>জুম নিয়ন্ত্রণ</span>
                  <span>{Math.round(zoom * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={3}
                  step={0.1}
                  value={zoom}
                  onChange={(e) => setZoom(parseFloat(e.target.value))}
                  style={{
                    width: '100%',
                    accentColor: 'var(--primary-color)',
                    cursor: 'pointer'
                  }}
                />
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', gap: '12px' }}>
                <button
                  type="button"
                  onClick={handleCancelCrop}
                  className="btn btn-secondary"
                  style={{ flex: 1, padding: '10px' }}
                >
                  বাতিল করুন
                </button>
                <button
                  type="button"
                  onClick={handleSaveCrop}
                  className="btn btn-primary"
                  style={{ flex: 1, padding: '10px' }}
                >
                  ক্রপ সম্পন্ন করুন
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <style jsx global>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        .animate-spin {
          animation: spin 1s linear infinite;
        }
      `}</style>
    </div>
  );
}
