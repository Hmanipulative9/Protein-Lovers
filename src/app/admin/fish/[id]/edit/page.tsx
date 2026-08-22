'use client';

import React, { useState, useEffect } from 'react';
import { supabase, isMockMode } from '@/lib/supabase';
import { toBanglaDigits, toEnglishDigits } from '@/lib/utils';
import { ArrowLeft, Camera, Loader2, Trash } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Cropper from 'react-easy-crop';
import { getCroppedImg } from '@/lib/crop-image';

interface FishItem {
  id: string;
  name: string;
  photo_url: string;
  additional_photos?: string[];
  video_url?: string | null;
  price: number;
  weight: string;
  note: string | null;
  in_stock: boolean;
}

const LOCAL_FALLBACK_PRODUCTS: FishItem[] = [
  {
    id: 'mock-1',
    name: 'পদ্মার তাজা ইলিশ',
    photo_url: '/images/hilsha.jpg',
    price: 1200,
    weight: '১ কেজি (আনুমানিক)',
    note: 'পদ্মা নদীর আসল রূপালি ইলিশ, অত্যন্ত সুস্বাদু!',
    in_stock: true
  },
  {
    id: 'mock-2',
    name: 'নদীর বড় রুই',
    photo_url: '/images/rui.jpg',
    price: 380,
    weight: '১ কেজি (কাটা ছাড়া)',
    note: 'লোকাল নদী থেকে সরাসরি আনা, সম্পূর্ণ তাজা ও ফরমালিন মুক্ত।',
    in_stock: true
  },
  {
    id: 'mock-3',
    name: 'বড় সাইজের গলদা চিংড়ি',
    photo_url: '/images/shrimp.jpg',
    price: 850,
    weight: '৫০০ গ্রাম',
    note: 'মিঠা পানির বড় গলদা চিংড়ি, রান্নার জন্য প্রস্তুত।',
    in_stock: false
  }
];

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function EditFishPage({ params }: PageProps) {
  const resolvedParams = React.use(params);
  const id = resolvedParams.id;

  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [weightGm, setWeightGm] = useState('');
  const [note, setNote] = useState('');
  
  // Photo states
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [originalPhotoUrl, setOriginalPhotoUrl] = useState('');
  
  // Additional photos states
  const [additionalFiles, setAdditionalFiles] = useState<File[]>([]);
  const [additionalPreviews, setAdditionalPreviews] = useState<string[]>([]);
  const [hasRemovedPhotos, setHasRemovedPhotos] = useState(false); // Flag to track if existing photo was deleted
  
  // Video states
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreview, setVideoPreview] = useState<string | null>(null);
  const [originalVideoUrl, setOriginalVideoUrl] = useState<string | null>(null);

  // Cropper states
  const [cropImageSrc, setCropImageSrc] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<any>(null);
  const [showCropper, setShowCropper] = useState(false);
  const [croppingFile, setCroppingFile] = useState<File | null>(null);

  const [inStock, setInStock] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const router = useRouter();

  // Helper to extract KG and GM amounts from saved weight string
  const parseWeightString = (weightStr: string) => {
    if (!weightStr) return;
    const matchKg = weightStr.match(/(\d+|[০-৯]+)\s*কেজি/);
    const matchGm = weightStr.match(/(\d+|[০-৯]+)\s*গ্রাম/);
    if (matchKg) setWeightKg(matchKg[1]);
    if (matchGm) setWeightGm(matchGm[1]);
  };

  useEffect(() => {
    async function loadFish() {
      try {
        const isMock = id.startsWith('mock-') || isMockMode;

        if (isMock) {
          const stored = localStorage.getItem('protin_lovers_local_fish');
          const list = stored ? JSON.parse(stored) : LOCAL_FALLBACK_PRODUCTS;
          const item = list.find((f: any) => f.id === id);
          if (item) {
            setName(item.name);
            setPrice(item.price.toString());
            parseWeightString(item.weight);
            setNote(item.note || '');
            setOriginalPhotoUrl(item.photo_url);
            setImagePreview(item.photo_url);
            setAdditionalPreviews(item.additional_photos || []);
            setVideoPreview(item.video_url || null);
            setOriginalVideoUrl(item.video_url || null);
            setInStock(item.in_stock);
          }
          setIsLoading(false);
          return;
        }

        const { data, error } = await supabase
          .from('fish')
          .select('*')
          .eq('id', id)
          .single();

        if (error) throw error;

        if (data) {
          setName(data.name);
          setPrice(data.price.toString());
          parseWeightString(data.weight);
          setNote(data.note || '');
          setOriginalPhotoUrl(data.photo_url);
          setImagePreview(data.photo_url);
          setAdditionalPreviews(data.additional_photos || []);
          setVideoPreview(data.video_url || null);
          setOriginalVideoUrl(data.video_url || null);
          setInStock(data.in_stock);
        }
      } catch (err) {
        console.warn('Failed to load fish, using mock item.', err);
        const stored = localStorage.getItem('protin_lovers_local_fish');
        const list = stored ? JSON.parse(stored) : LOCAL_FALLBACK_PRODUCTS;
        const item = list.find((f: any) => f.id === id) || list[0];
        setName(item.name);
        setPrice(item.price.toString());
        parseWeightString(item.weight);
        setNote(item.note || '');
        setOriginalPhotoUrl(item.photo_url);
        setImagePreview(item.photo_url);
        setAdditionalPreviews(item.additional_photos || []);
        setVideoPreview(item.video_url || null);
        setOriginalVideoUrl(item.video_url || null);
        setInStock(item.in_stock);
      } finally {
        setIsLoading(false);
      }
    }

    loadFish();
  }, [id]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImageFile(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);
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
    // If the index belongs to already saved items (non-file URLs), track it
    const removedItem = additionalPreviews[index];
    if (removedItem && !removedItem.startsWith('data:')) {
      setHasRemovedPhotos(true);
    }
    
    // Remove from previews
    setAdditionalPreviews((prev) => prev.filter((_, i) => i !== index));
    
    // Check if it was in the recently added files array
    // Previews length represents existing items + added files.
    // If we calculate the offset:
    const savedItemsCount = additionalPreviews.length - additionalFiles.length;
    if (index >= savedItemsCount) {
      const fileIndex = index - savedItemsCount;
      setAdditionalFiles((prev) => prev.filter((_, i) => i !== fileIndex));
    }
  };

  const handleVideoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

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

  const compressImage = (file: File): Promise<Blob> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new window.Image();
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

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const cleanPrice = toEnglishDigits(price).trim();
    const cleanKg = toEnglishDigits(weightKg).trim();
    const cleanGm = toEnglishDigits(weightGm).trim();

    if (!name) {
      alert('অনুগ্রহ করে মাছের নাম টাইপ করুন।');
      return;
    }
    if (!cleanPrice || isNaN(parseFloat(cleanPrice))) {
      alert('অনুগ্রহ করে সঠিক মূল্য টাইপ করুন (উদা: ১২০০)।');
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

      // 1. Process Main Photo
      let finalPhotoUrl = originalPhotoUrl;
      if (imageFile) {
        try {
          const compressedBlob = await compressImage(imageFile);
          const base64Str = await blobToBase64(compressedBlob);

          if (id.startsWith('mock-') || isMockMode) {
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
            } catch (storageErr) {
              console.warn('Storage upload failed, using base64 fallback.', storageErr);
              finalPhotoUrl = base64Str;
            }
          }
        } catch (err) {
          console.error(err);
        }
      }

      // 2. Process Additional Photos (maintain already saved ones + process new uploads)
      const finalAdditionalPhotos: string[] = [];
      
      // Filter existing saved photos that were NOT removed
      const existingSavedPhotos = additionalPreviews.filter(p => !p.startsWith('data:'));
      finalAdditionalPhotos.push(...existingSavedPhotos);

      // Compress and upload/convert new files
      for (const file of additionalFiles) {
        try {
          const compressedBlob = await compressImage(file);
          const base64Str = await blobToBase64(compressedBlob);

          if (id.startsWith('mock-') || isMockMode) {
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
              console.warn('Additional photo upload failed, using base64.', err);
              finalAdditionalPhotos.push(base64Str);
            }
          }
        } catch (err) {
          console.error('Failed to compress file', err);
        }
      }

      // 3. Process Video
      const DEFAULT_MOCK_VIDEO = 'https://assets.mixkit.co/videos/preview/mixkit-underwater-light-beams-and-fish-41589-large.mp4';
      let finalVideoUrl: string | null = originalVideoUrl;

      // If video preview was cleared, remove the url
      if (!videoPreview) {
        finalVideoUrl = null;
      }

      if (videoFile) {
        if (id.startsWith('mock-') || isMockMode) {
          finalVideoUrl = videoPreview || DEFAULT_MOCK_VIDEO;
        } else {
          try {
            const fileExt = videoFile.name.split('.').pop() || 'mp4';
            const fileName = `${Math.random().toString(36).substring(2)}-${Date.now()}.${fileExt}`;
            
            const { error: uploadError } = await supabase.storage
              .from('fish-photos')
              .upload(fileName, videoFile, { contentType: videoFile.type || 'video/mp4' });

            if (uploadError) throw uploadError;

            const { data: { publicUrl } } = supabase.storage
              .from('fish-photos')
              .getPublicUrl(fileName);

            finalVideoUrl = publicUrl;
          } catch (err) {
            console.warn('Video upload failed, using fallback.', err);
            finalVideoUrl = videoPreview || DEFAULT_MOCK_VIDEO;
          }
        }
      }

      const isMock = id.startsWith('mock-') || isMockMode;

      if (isMock) {
        try {
          const stored = localStorage.getItem('protin_lovers_local_fish');
          let list = stored ? JSON.parse(stored) : LOCAL_FALLBACK_PRODUCTS;
          list = list.map((f: any) => f.id === id ? {
            ...f,
            name,
            price: parseFloat(cleanPrice),
            weight: combinedWeight,
            note: note ? note.trim() : null,
            photo_url: finalPhotoUrl,
            additional_photos: finalAdditionalPhotos,
            video_url: finalVideoUrl,
            in_stock: inStock
          } : f);
          localStorage.setItem('protin_lovers_local_fish', JSON.stringify(list));
        } catch (e) {
          console.error('Failed to save local edit:', e);
        }
      } else {
        const { error: updateError } = await supabase
          .from('fish')
          .update({
            name,
            price: parseFloat(cleanPrice),
            weight: combinedWeight,
            note: note ? note.trim() : null,
            photo_url: finalPhotoUrl,
            additional_photos: finalAdditionalPhotos,
            video_url: finalVideoUrl,
            in_stock: inStock
          })
          .eq('id', id);

        if (updateError) throw updateError;
      }

      router.push('/admin/fish');
    } catch (err: any) {
      alert(err.message || 'মাছের বিবরণ সংরক্ষণ করা যায়নি।');
      setIsSaving(false);
    }
  };

  const removeSelectedImage = () => {
    setImageFile(null);
    setImagePreview(originalPhotoUrl);
  };

  if (isLoading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#060913', color: '#f8fafc', flexDirection: 'column', gap: '16px' }}>
        <Loader2 className="animate-spin" size={32} color="var(--primary-color)" />
        <p>মাছের তথ্য লোড হচ্ছে...</p>
        <style jsx global>{`
          @keyframes spin { to { transform: rotate(360deg); } }
          .animate-spin { animation: spin 1s linear infinite; }
        `}</style>
      </div>
    );
  }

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
            মাছের তথ্য সংশোধন (সম্পাদনা)
          </h1>

          <form onSubmit={handleSave}>
            {/* Primary Photo */}
            <div className="form-group">
              <label className="form-label">মাছের মূল ছবি</label>
              {imagePreview ? (
                <div className="img-preview-container">
                  <img src={imagePreview} alt="Preview" className="img-preview" />
                  <button
                    type="button"
                    className="img-preview-remove"
                    onClick={removeSelectedImage}
                    title="ছবি পরিবর্তন করুন"
                  >
                    <Trash size={16} />
                  </button>
                </div>
              ) : (
                <label className="file-upload-box flex-center" style={{ flexDirection: 'column', gap: '8px' }}>
                  <Camera size={28} color="var(--primary-color)" />
                  <span style={{ fontSize: '14px', fontWeight: 600 }}>ছবি নির্বাচন করুন</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    style={{ display: 'none' }}
                  />
                </label>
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
                  <span>তথ্য সংরক্ষণ হচ্ছে...</span>
                </>
              ) : (
                <span>মাছের তথ্য সংশোধন করুন</span>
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
