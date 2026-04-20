import React, { useState, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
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
  const { id } = useParams();
  const navigate = useNavigate();
  
  // Refs to trigger hidden file inputs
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

  // The actual GCP Upload Logic
  const uploadToGCS = async (file, type) => {
    try {
      setIsUploading(true);

      const res = await fetch(
        `${import.meta.env.VITE_API_URL}/api/reports/upload-url?fileName=${file.name}&fileType=${file.type}&reportId=${id}&type=${type}`
      );

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to get upload URL");
      }

      const { uploadUrl, publicUrl } = data;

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
      alert("Please select or upload a cover image.");
      return;
    }

    try {
      setIsUploading(true);
      await fetch(`${import.meta.env.VITE_API_URL}/api/reports/${id}/design`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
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
    <div className="min-h-screen bg-slate-50 font-sans pb-24 selection:bg-blue-100 selection:text-blue-900">
      <ReportWorkflowHeader currentStep={1} />
      
      <main className="max-w-5xl mx-auto px-6 py-10">
        
        {/* Page Header */}
        <div className="mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 mb-4 rounded-full bg-blue-100 text-blue-700 text-xs font-bold uppercase tracking-widest border border-blue-200">
            <Palette className="h-3.5 w-3.5" /> Branding & Design
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            Customize Your Report Cover
          </h1>
          <p className="text-slate-500 mt-2 text-lg max-w-2xl">
            Upload your company logo, select a stunning cover image, and choose a layout to make your report stand out.
          </p>
        </div>

        <Card className="rounded-3xl shadow-xl shadow-slate-200/40 border border-slate-200 overflow-hidden bg-white">
          <CardContent className="p-8 sm:p-12 space-y-12">

            {/* 1. Logo Section */}
            <section>
              <div className="flex items-center gap-3 mb-5">
                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold text-sm">1</div>
                <h3 className="text-xl font-bold text-slate-800">Upload Company Logo</h3>
              </div>
              
              <input type="file" ref={logoInputRef} className="hidden" onChange={onLogoChange} accept="image/*" />
              
              <div 
                onClick={() => logoInputRef.current.click()}
                className={cn(
                  "border-2 border-dashed rounded-2xl p-8 flex flex-col items-center justify-center transition-all cursor-pointer group h-40",
                  logo ? "border-blue-200 bg-blue-50/30 hover:bg-blue-50" : "border-slate-300 bg-slate-50 hover:bg-blue-50 hover:border-blue-400"
                )}
              >
                {logo ? (
                  <div className="relative w-full h-full flex items-center justify-center">
                    <img src={logo} alt="Logo preview" className="max-h-full max-w-[200px] object-contain drop-shadow-sm" />
                    <div className="absolute inset-0 bg-white/80 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity rounded-xl">
                      <span className="text-sm font-bold text-blue-600 flex items-center gap-2">
                        <UploadCloud className="h-4 w-4" /> Change Logo
                      </span>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="w-14 h-14 bg-white border border-slate-200 rounded-full flex items-center justify-center mb-3 shadow-sm group-hover:scale-110 group-hover:border-blue-200 group-hover:text-blue-600 transition-all text-slate-400">
                      {isUploading ? <Loader2 className="h-6 w-6 animate-spin text-blue-600" /> : <UploadCloud className="h-6 w-6" />}
                    </div>
                    <p className="text-sm font-semibold text-slate-700">
                      {isUploading ? "Uploading logo..." : "Click to browse or drag & drop"}
                    </p>
                    <p className="text-xs text-slate-400 mt-1">PNG, JPG, or SVG (max. 5MB)</p>
                  </>
                )}
              </div>
            </section>

            <hr className="border-slate-100" />

            {/* 2. Cover Image Section */}
            <section>
              <div className="flex items-center gap-3 mb-5">
                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold text-sm">2</div>
                <h3 className="text-xl font-bold text-slate-800">Select Cover Image <span className="text-red-500">*</span></h3>
              </div>
              
              <input type="file" ref={coverInputRef} className="hidden" onChange={onCustomCoverChange} accept="image/*" />
              
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {/* Upload Custom Cover Tile */}
                <div 
                  onClick={() => coverInputRef.current.click()}
                  className="border-2 border-dashed border-slate-300 bg-slate-50 hover:bg-blue-50 hover:border-blue-400 rounded-2xl flex flex-col items-center justify-center p-4 text-center cursor-pointer transition-all group min-h-[140px]"
                >
                  <div className="w-10 h-10 bg-white border border-slate-200 rounded-full flex items-center justify-center mb-3 shadow-sm group-hover:scale-110 group-hover:border-blue-200 group-hover:text-blue-600 transition-all text-slate-400">
                    <ImageIcon className="h-5 w-5" />
                  </div>
                  <span className="text-sm font-bold text-slate-700 group-hover:text-blue-700">Upload Custom</span>
                </div>
                
                {/* Preset Images */}
                {coverImages.map((img) => {
                  const isSelected = selectedCover === img.url;
                  return (
                    <div 
                      key={img.id}
                      onClick={() => setSelectedCover(img.url)}
                      className={cn(
                        "relative h-[140px] rounded-2xl overflow-hidden cursor-pointer transition-all duration-300 group",
                        isSelected ? "ring-4 ring-blue-600 ring-offset-2 scale-[0.98] shadow-lg" : "hover:opacity-90 hover:shadow-md"
                      )}
                    >
                      <img src={img.url} alt={img.alt} className="w-full h-full object-cover" />
                      
                      {/* Dark overlay gradient for better contrast */}
                      <div className={cn("absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 transition-opacity", isSelected && "opacity-100")}></div>

                      {isSelected && (
                        <div className="absolute top-3 right-3 bg-blue-600 text-white rounded-full p-1 shadow-md">
                          <CheckCircle2 className="h-5 w-5" />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            <hr className="border-slate-100" />

            {/* 3. Layout Section */}
            <section>
              <div className="flex items-center gap-3 mb-5">
                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold text-sm">3</div>
                <h3 className="text-xl font-bold text-slate-800">Select Cover Layout <span className="text-red-500">*</span></h3>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
                {[1, 2, 3, 4].map((i) => {
                  const isSelected = layout === `layout-${i}`;
                  return (
                    <div
                      key={i}
                      onClick={() => setLayout(`layout-${i}`)}
                      className={cn(
                        "aspect-[1/1.4] rounded-2xl cursor-pointer overflow-hidden relative transition-all duration-300 group bg-slate-100",
                        isSelected 
                          ? "ring-4 ring-blue-600 ring-offset-2 shadow-xl scale-[0.98]" 
                          : "border-2 border-slate-200 hover:border-blue-400 hover:shadow-lg"
                      )}
                    >
                      {/* Background Cover */}
                      {selectedCover ? (
                        <img src={selectedCover} className="absolute inset-0 w-full h-full object-cover" alt="Cover preview" />
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center text-slate-300">
                          <LayoutTemplate className="h-10 w-10 opacity-50" />
                        </div>
                      )}

                      {/* Mock Layout Overlays */}
                      {i === 1 && (
                        <div className="absolute bottom-3 left-3 right-3 bg-white/95 backdrop-blur-sm p-3 rounded-lg shadow-lg text-center transform transition-transform group-hover:-translate-y-1">
                          {logo && <img src={logo} className="h-5 mx-auto mb-2 object-contain" alt="logo" />}
                          <div className="text-[11px] font-extrabold text-slate-800 leading-tight">Sustainability Report</div>
                          <div className="text-[9px] text-slate-500 font-medium mt-0.5">Company Name</div>
                        </div>
                      )}

                      {i === 2 && (
                        <div className="absolute inset-0 flex items-center justify-center p-4">
                          <div className="bg-white/95 backdrop-blur-sm p-4 w-full rounded-xl shadow-xl text-center transform transition-transform group-hover:scale-105">
                            {logo && <img src={logo} className="h-5 mx-auto mb-2 object-contain" alt="logo" />}
                            <div className="text-[11px] font-extrabold text-slate-800 leading-tight">Sustainability Report</div>
                            <div className="text-[9px] text-slate-500 font-medium mt-0.5">Company Name</div>
                          </div>
                        </div>
                      )}

                      {i === 3 && (
                        <>
                          <div className="absolute top-3 left-3 right-3 bg-white/95 backdrop-blur-sm p-2 rounded-lg shadow-md text-center">
                            {logo && <img src={logo} className="h-4 mx-auto object-contain" alt="logo" />}
                          </div>
                          <div className="absolute bottom-3 left-3 right-3 bg-white/95 backdrop-blur-sm p-3 rounded-lg shadow-lg text-center transform transition-transform group-hover:-translate-y-1">
                            <div className="text-[11px] font-extrabold text-slate-800 leading-tight">Sustainability Report</div>
                            <div className="text-[9px] text-slate-500 font-medium mt-0.5">Company Name</div>
                          </div>
                        </>
                      )}

                      {i === 4 && (
                        <div className="absolute top-3 left-3 right-3 bg-white/95 backdrop-blur-sm p-3 rounded-lg shadow-lg text-center transform transition-transform group-hover:translate-y-1">
                          {logo && <img src={logo} className="h-5 mx-auto mb-2 object-contain" alt="logo" />}
                          <div className="text-[11px] font-extrabold text-slate-800 leading-tight">Sustainability Report</div>
                          <div className="text-[9px] text-slate-500 font-medium mt-0.5">Company Name</div>
                        </div>
                      )}

                      {/* Selection Checkmark */}
                      {isSelected && (
                        <div className="absolute top-3 right-3 bg-blue-600 text-white rounded-full p-1 shadow-md z-10">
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

      {/* Fixed Bottom Action Bar */}
      <div className="fixed bottom-0 left-0 md:left-[280px] right-0 bg-white/90 backdrop-blur-md border-t border-slate-200 px-6 sm:px-10 py-4 flex justify-between items-center z-40 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
        <Button
          variant="ghost"
          onClick={() => navigate(-1)}
          className="text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-xl px-4 font-semibold"
        >
          <ArrowLeft className="h-4 w-4 mr-2" /> Back
        </Button>

        <Button
          onClick={handleFinish}
          disabled={isUploading || !selectedCover}
          className="bg-blue-600 hover:bg-blue-700 text-white px-6 sm:px-8 h-12 rounded-xl text-sm sm:text-base font-bold shadow-lg shadow-blue-600/20 transition-all group disabled:opacity-70 disabled:cursor-not-allowed"
        >
          {isUploading ? (
            <>
              <Loader2 className="h-5 w-5 mr-2 animate-spin" /> Saving...
            </>
          ) : (
            <>
              <span className="hidden sm:inline">Save & Continue</span>
              <span className="sm:hidden">Next Step</span>
              <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
            </>
          )}
        </Button>
      </div>
      
    </div>
  );
};

export default ReportDesignPage;