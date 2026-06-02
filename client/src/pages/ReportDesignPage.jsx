/* eslint-disable no-unused-vars */
import React, { useState, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useTranslate } from "@/hooks/useTranslate";
import ReportWorkflowHeader from "@/components/ui/ReportWorkflowHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { 
  Palette, 
  UploadCloud, 
  Image as ImageIcon, 
  LayoutTemplate, 
  CheckCircle2, 
  ArrowRight, 
  ArrowLeft,
  Loader2
} from "lucide-react";
import { cn } from "@/lib/utils";

const ReportDesignPage = () => {
  const t = useTranslate();
  const { id } = useParams();
  const navigate = useNavigate();
  
  const logoInputRef = useRef(null);
  const coverInputRef = useRef(null);

  const [logo, setLogo] = useState(null);
  const [selectedCover, setSelectedCover] = useState(null);
  const [layout, setLayout] = useState("layout-1");
  const [isUploading, setIsUploading] = useState(false);

  const coverImages = [
    { id: 1, url: "/covers/ship.webp", alt: "Shipping" },
    { id: 2, url: "/covers/Canyon.jpeg", alt: "Canyon" },
    { id: 3, url: "/covers/Trees.avif", alt: "Forest" },
    { id: 4, url: "/covers/Mountains.jpg", alt: "Mountains" },
    { id: 5, url: "/covers/Autumn.jpg", alt: "Autumn Trees" },
    { id: 6, url: "/covers/dock.jpg", alt: "Water Dock" },
  ];

  const uploadToGCS = async (file, type) => {
  try {
    setIsUploading(true);

    // Get the token you stored during login
    const token = localStorage.getItem("token"); 

    const res = await fetch(
      `${import.meta.env.VITE_API_URL}/api/reports/upload-url?fileName=${file.name}&fileType=${file.type}&reportId=${id}&type=${type}`,
      {
        method: "GET",
        headers: {
          // ADD THIS LINE
          "Authorization": `Bearer ${token}`, 
        },
      }
    );

    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Failed to get upload URL");

    const { uploadUrl, publicUrl } = data;
    
    // This second fetch (the actual upload to Google) 
    // does NOT need the Bearer token, it uses the Signed URL.
    await fetch(uploadUrl, {
      method: "PUT",
      body: file,
      headers: { "Content-Type": file.type },
    });
    
    return publicUrl;
  } catch (err) {
    console.error("Upload failed", err);
  } finally {
    setIsUploading(false);
  }
};

  const onLogoChange = async (e) => {
    if (e.target.files?.[0]) {
      const url = await uploadToGCS(e.target.files[0], "logo");
      setLogo(url);
    }
  };

  const onCustomCoverChange = async (e) => {
    if (e.target.files?.[0]) {
      const url = await uploadToGCS(e.target.files[0], "cover");
      setSelectedCover(url);
    }
  };

  const handleFinish = async () => {
    if (!selectedCover) {
      alert(t('report_design.alerts.select_cover') || "Please select a cover image.");
      return;
    }

    try {
    setIsUploading(true);
    const token = localStorage.getItem("token"); // Get token

    await fetch(`${import.meta.env.VITE_API_URL}/api/reports/${id}/design`, {
      method: "PATCH",
      headers: { 
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}` // ADD THIS LINE
      },
      body: JSON.stringify({
        logoUrl: logo,
        coverImage: selectedCover,
        coverLayout: layout,
      }),
    });
    navigate(`/app/report/${id}/content`);
  } catch (err) {
    console.error("Save failed", err);
  } finally {
    setIsUploading(false);
  }
};

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 font-sans pb-24 selection:bg-blue-100 selection:text-blue-900 transition-colors duration-300">
      <ReportWorkflowHeader currentStep={1} />
      
      <main className="max-w-5xl mx-auto px-6 py-10">
        
        <div className="mb-10 text-left">
          <div className="inline-flex items-center gap-2 px-3 py-1 mb-4 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 text-xs font-bold uppercase tracking-widest border border-blue-200 dark:border-blue-800/50 transition-colors">
            <Palette className="h-3.5 w-3.5" /> {t('report_design.badge') || "Design"}
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight transition-colors">
            {t('report_design.title') || "Report Design"}
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-2 text-lg max-w-2xl transition-colors">
            {t('report_design.subtitle') || "Customize the look and feel of your final ESG report."}
          </p>
        </div>

        <Card className="rounded-3xl shadow-xl shadow-slate-200/40 dark:shadow-none border border-slate-200 dark:border-slate-800 overflow-hidden bg-white dark:bg-slate-900 transition-colors">
          <CardContent className="p-8 sm:p-12 space-y-12 text-left">

            {/* 1. Logo Section */}
            <section>
              <div className="flex items-center gap-3 mb-5">
                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-400 font-bold text-sm transition-colors">1</div>
                <h3 className="text-xl font-bold text-slate-800 dark:text-slate-100 transition-colors">{t('report_design.sections.logo_title') || "Company Logo"}</h3>
              </div>
              
              <input type="file" ref={logoInputRef} className="hidden" onChange={onLogoChange} accept="image/*" />
              
              <div 
                onClick={() => logoInputRef.current.click()}
                className={cn(
                  "border-2 border-dashed rounded-2xl p-8 flex flex-col items-center justify-center transition-all cursor-pointer group h-40",
                  logo 
                    ? "border-blue-200 dark:border-blue-800 bg-blue-50/30 dark:bg-blue-900/20 hover:bg-blue-50 dark:hover:bg-blue-900/40" 
                    : "border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/50 hover:bg-blue-50 dark:hover:bg-slate-800 hover:border-blue-400 dark:hover:border-blue-500"
                )}
              >
                {logo ? (
                  <div className="relative w-full h-full flex items-center justify-center">
                    <img src={logo} alt="Logo preview" className="max-h-full max-w-[200px] object-contain drop-shadow-sm" />
                    <div className="absolute inset-0 bg-white/80 dark:bg-slate-900/80 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity rounded-xl">
                      <span className="text-sm font-bold text-blue-600 dark:text-blue-400 flex items-center gap-2">
                        <UploadCloud className="h-4 w-4" /> {t('report_design.sections.logo_change') || "Change Logo"}
                      </span>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="w-14 h-14 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-full flex items-center justify-center mb-3 shadow-sm group-hover:scale-110 transition-all text-slate-400 dark:text-slate-500">
                      {isUploading ? <Loader2 className="h-6 w-6 animate-spin text-blue-600 dark:text-blue-400" /> : <UploadCloud className="h-6 w-6" />}
                    </div>
                    <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 transition-colors">
                      {isUploading ? (t('report_design.sections.logo_uploading') || "Uploading...") : (t('report_design.sections.logo_placeholder') || "Click to upload")}
                    </p>
                    <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 transition-colors">{t('report_design.sections.logo_hint') || "PNG, JPG, or SVG (Max 5MB)"}</p>
                  </>
                )}
              </div>
            </section>

            <hr className="border-slate-100 dark:border-slate-800 transition-colors" />

            {/* 2. Cover Image Section */}
            <section>
              <div className="flex items-center gap-3 mb-5">
                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-400 font-bold text-sm transition-colors">2</div>
                <h3 className="text-xl font-bold text-slate-800 dark:text-slate-100 transition-colors">{t('report_design.sections.cover_title') || "Cover Image"} <span className="text-red-500">*</span></h3>
              </div>
              
              <input type="file" ref={coverInputRef} className="hidden" onChange={onCustomCoverChange} accept="image/*" />
              
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                <div 
                  onClick={() => coverInputRef.current.click()}
                  className="border-2 border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/50 hover:bg-blue-50 dark:hover:bg-slate-800 hover:border-blue-400 dark:hover:border-blue-500 rounded-2xl flex flex-col items-center justify-center p-4 text-center cursor-pointer transition-all group min-h-[140px]"
                >
                  <div className="w-10 h-10 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-full flex items-center justify-center mb-3 shadow-sm group-hover:scale-110 transition-all text-slate-400 dark:text-slate-500">
                    <ImageIcon className="h-5 w-5" />
                  </div>
                  <span className="text-sm font-bold text-slate-700 dark:text-slate-300 group-hover:text-blue-700 dark:group-hover:text-blue-400 transition-colors">{t('report_design.sections.cover_upload') || "Upload Custom"}</span>
                </div>
                
                {coverImages.map((img) => {
                  const isSelected = selectedCover === img.url;
                  return (
                    <div 
                      key={img.id}
                      onClick={() => setSelectedCover(img.url)}
                      className={cn(
                        "relative h-[140px] rounded-2xl overflow-hidden cursor-pointer transition-all duration-300 group",
                        isSelected ? "ring-4 ring-blue-600 dark:ring-blue-500 ring-offset-2 ring-offset-white dark:ring-offset-slate-900 scale-[0.98] shadow-lg" : "hover:opacity-90 hover:shadow-md"
                      )}
                    >
                      <img src={img.url} alt={img.alt} className="w-full h-full object-cover" />
                      <div className={cn("absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 transition-opacity", isSelected && "opacity-100")}></div>
                      {isSelected && (
                        <div className="absolute top-3 right-3 bg-blue-600 dark:bg-blue-500 text-white rounded-full p-1 shadow-md transition-colors">
                          <CheckCircle2 className="h-5 w-5" />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            <hr className="border-slate-100 dark:border-slate-800 transition-colors" />

            {/* 3. Layout Section */}
            <section>
              <div className="flex items-center gap-3 mb-5">
                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-400 font-bold text-sm transition-colors">3</div>
                <h3 className="text-xl font-bold text-slate-800 dark:text-slate-100 transition-colors">{t('report_design.sections.layout_title') || "Cover Layout"} <span className="text-red-500">*</span></h3>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
                {[1, 2, 3, 4].map((i) => {
                  const isSelected = layout === `layout-${i}`;
                  return (
                    <div
                      key={i}
                      onClick={() => setLayout(`layout-${i}`)}
                      className={cn(
                        "aspect-[1/1.4] rounded-2xl cursor-pointer overflow-hidden relative transition-all duration-300 group bg-slate-100 dark:bg-slate-800",
                        isSelected 
                          ? "ring-4 ring-blue-600 dark:ring-blue-500 ring-offset-2 ring-offset-white dark:ring-offset-slate-900 shadow-xl scale-[0.98]" 
                          : "border-2 border-slate-200 dark:border-slate-700 hover:border-blue-400 dark:hover:border-blue-500 hover:shadow-lg"
                      )}
                    >
                      {selectedCover ? (
                        <img src={selectedCover} className="absolute inset-0 w-full h-full object-cover" alt="Cover preview" />
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center text-slate-300 dark:text-slate-600 transition-colors">
                          <LayoutTemplate className="h-10 w-10 opacity-50" />
                        </div>
                      )}

                      {/* Mock Layout Overlays with Translations */}
                      {(i === 1 || i === 3) && (
                        <div className={cn(
                          "absolute left-3 right-3 bg-white/95 dark:bg-slate-950/95 backdrop-blur-sm p-3 rounded-lg shadow-lg text-center transform transition-all group-hover:-translate-y-1",
                          i === 1 ? "bottom-3" : "bottom-3"
                        )}>
                          {i === 3 && (
                             <div className="absolute -top-16 left-0 right-0 bg-white/95 dark:bg-slate-950/95 backdrop-blur-sm p-2 rounded-lg shadow-md mb-2 transition-colors">
                               {logo && <img src={logo} className="h-4 mx-auto object-contain" alt="logo" />}
                             </div>
                          )}
                          {i === 1 && logo && <img src={logo} className="h-5 mx-auto mb-2 object-contain" alt="logo" />}
                          <div className="text-[11px] font-extrabold text-slate-800 dark:text-slate-200 leading-tight transition-colors">{t('report_design.mock.report_title') || "Sustainability Report"}</div>
                          <div className="text-[9px] text-slate-500 dark:text-slate-400 font-medium mt-0.5 transition-colors">{t('report_design.mock.company_placeholder') || "Company Name"}</div>
                        </div>
                      )}

                      {i === 2 && (
                        <div className="absolute inset-0 flex items-center justify-center p-4">
                          <div className="bg-white/95 dark:bg-slate-950/95 backdrop-blur-sm p-4 w-full rounded-xl shadow-xl text-center transform transition-all group-hover:scale-105">
                            {logo && <img src={logo} className="h-5 mx-auto mb-2 object-contain" alt="logo" />}
                            <div className="text-[11px] font-extrabold text-slate-800 dark:text-slate-200 leading-tight transition-colors">{t('report_design.mock.report_title') || "Sustainability Report"}</div>
                            <div className="text-[9px] text-slate-500 dark:text-slate-400 font-medium mt-0.5 transition-colors">{t('report_design.mock.company_placeholder') || "Company Name"}</div>
                          </div>
                        </div>
                      )}

                      {i === 4 && (
                        <div className="absolute top-3 left-3 right-3 bg-white/95 dark:bg-slate-950/95 backdrop-blur-sm p-3 rounded-lg shadow-lg text-center transform transition-all group-hover:translate-y-1">
                          {logo && <img src={logo} className="h-5 mx-auto mb-2 object-contain" alt="logo" />}
                          <div className="text-[11px] font-extrabold text-slate-800 dark:text-slate-200 leading-tight transition-colors">{t('report_design.mock.report_title') || "Sustainability Report"}</div>
                          <div className="text-[9px] text-slate-500 dark:text-slate-400 font-medium mt-0.5 transition-colors">{t('report_design.mock.company_placeholder') || "Company Name"}</div>
                        </div>
                      )}

                      {isSelected && (
                        <div className="absolute top-3 right-3 bg-blue-600 dark:bg-blue-500 text-white rounded-full p-1 shadow-md z-10 transition-colors">
                          <CheckCircle2 className="h-4 w-4" />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

          </CardContent>
        </Card>

      </main>

      <div className="fixed bottom-0 left-0 md:left-[280px] right-0 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 px-6 sm:px-10 py-4 flex justify-between items-center z-40 shadow-sm transition-colors duration-300">
        <Button
          variant="ghost"
          onClick={() => navigate(-1)}
          className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl px-4 font-semibold transition-colors"
        >
          <ArrowLeft className="h-4 w-4 mr-2" /> {t('report_design.actions.back') || "Back"}
        </Button>

        <Button
          onClick={handleFinish}
          disabled={isUploading || !selectedCover}
          className="bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500 text-white px-6 sm:px-8 h-12 rounded-xl text-sm sm:text-base font-bold shadow-lg shadow-blue-600/20 transition-all group disabled:opacity-70"
        >
          {isUploading ? (
            <>
              <Loader2 className="h-5 w-5 mr-2 animate-spin" /> {t('report_design.actions.saving') || "Saving..."}
            </>
          ) : (
            <>
              <span className="hidden sm:inline">{t('report_design.actions.save_continue') || "Save & Continue"}</span>
              <span className="sm:hidden">{t('report_design.actions.next_step') || "Next"}</span>
              <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
            </>
          )}
        </Button>
      </div>
      
    </div>
  );
};

export default ReportDesignPage;