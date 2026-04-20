import React, { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import ReportWorkflowHeader from "@/components/ui/ReportWorkflowHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, BookOpen, Info } from "lucide-react";
import { cn } from "@/lib/utils";

// GRI Slides
const griSlides = [
  {
    title: "Introduction to Global Reporting Initiative (GRI) 2021",
    content: `The GRI Standards enable any organization — large or small, private or public — to understand and report on their impacts on the economy, environment, and people in a comparable and credible way, thereby increasing transparency on their contribution to sustainable development. In addition to reporting companies, the Standards are highly relevant to many stakeholders — including investors, policymakers, capital markets, and civil society.

The GRI Standards create a common language for organizations and stakeholders, with which the economic, environmental, and social impacts of organizations can be communicated and understood. The Standards are designed to enhance the global comparability and quality of information on these impacts, thereby enabling greater transparency and accountability of organizations.

Sustainability reporting based on the GRI Standards should provide a balanced and reasonable representation of an organization’s positive and negative contributions towards the goal of sustainable development.`
  },
  {
    title: "Structure of the GRI 2021 Standards",
    content: `The GRI Standards are structured as a system of interrelated standards that are organized into three series: GRI Universal Standards, GRI Sector Standards, and GRI Topic Standards.

Universal Standards (GRI 1, GRI 2, and GRI 3): These comprise the foundation of the GRI system and explain key concepts for sustainability reporting. They are used by all organizations when reporting in accordance with the GRI Standards.

Sector Standards: These recommend material topics and topic standards based on the sector in which an organization operates. Currently, GRI only has 1 Sector Standard in effect (Oil and Gas).

Topic Standards: These include numerous topic-specific Standards used to report information on an organization’s impacts related to economic, environmental, and social topics. Organizations use these according to their list of material topics.`
  },
  {
    title: "Four Steps for Determining Material Topics",
    content: `Step 1: Understand the Organization’s Context
Begin by developing an overview of the organization’s activities, business relationships, and stakeholders. Include all entities under its control, such as subsidiaries or affiliates, and involve key departments (e.g., communications, HR, legal). Reference sector-specific standards to guide this process. Key aspects include purpose, business model, activities, and stakeholders.

Step 2: Identify Actual and Potential Impacts
Assess both actual and potential impacts—positive and negative—on the economy, environment, and people. Sources of information include internal audits, stakeholder feedback, external reports, and grievance mechanisms. Identify impacts across the organization’s value chain and adjust assessments as activities evolve.

Step 3: Assess Impact Significance
Prioritize impacts by assessing their significance. This involves considering the severity, scale, scope, and likelihood of negative impacts (e.g., non-compliance or human rights violations). For positive impacts, assess the potential benefit and likelihood. Prioritization ensures resources focus on the most significant issues.

Step 4: Prioritize Material Topics for Reporting
Group and rank impacts to determine material topics for reporting, based solely on significance. Set a threshold for which impacts to include. Negative impacts are prioritized separately from positive ones. Testing and approval of material topics should involve sector experts and governance bodies.`
  },
  {
    title: "GRI 2021 Content Index",
    content: `The GRI Content Index is a key component of the Global Reporting Initiative (GRI) Standards, which helps companies ensure that their sustainability reports are clear, transparent, and easily navigable for stakeholders. The index is essentially a table that lists all the GRI disclosures relevant to a company’s sustainability efforts, specifying where in the report each disclosure is addressed. It provides a structured overview of the report's alignment with GRI Standards, enabling stakeholders, such as investors and regulators, to easily track the company's compliance with these globally recognized reporting frameworks.

Publishing a content index is a mandatory requirement under the GRI Standards. After reviewing and addressing each disclosure, companies must ensure that all relevant information is accurately integrated into a GRI Content Index.

GRI provides a template you could use to publish your content index. By using GRI's content index template, you can create a complete GRI content index that helps stakeholders navigate the disclosures and information that your organization has reported.`
  }
];

// SASB Slides
const sasbSlides = [
  {
    title: "Introduction to SASB",
    content: `SASB (Sustainability Accounting Standards Board) provides industry-specific standards that help companies disclose financially material sustainability information to investors. 

By focusing on financial materiality, SASB standards enable businesses to identify, manage, and communicate the sustainability factors most likely to impact their financial condition or operating performance.`
  },
  {
    title: "Structure of SASB",
    content: `SASB standards are organized by industry and focus on financially material ESG topics relevant to each sector. 

Rather than a one-size-fits-all approach, SASB provides tailored metrics for 77 distinct industries across 11 overarching sectors, ensuring that disclosures are highly relevant to the specific operational realities of your business.`
  }
];

const ReportInfoPage = () => {
  const navigate = useNavigate();
  const { id, framework } = useParams();

  const normalizedFramework = framework?.toLowerCase();
  
  // Choose slides dynamically
  const slides = normalizedFramework === "gri" 
    ? griSlides 
    : normalizedFramework === "sasb" 
    ? sasbSlides 
    : [];

  const [page, setPage] = useState(0);

  const nextPage = () => {
    if (page < slides.length - 1) setPage(page + 1);
  };

  const prevPage = () => {
    if (page > 0) setPage(page - 1);
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans flex flex-col pb-24 selection:bg-blue-100 selection:text-blue-900">
      
      {/* Header */}
      <ReportWorkflowHeader currentStep={0} />

      {/* Main Content */}
      <main className="flex-1 w-full max-w-4xl mx-auto px-6 py-8 flex flex-col h-full">
        
        {/* Top Badges & Titles */}
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 mb-3 rounded-full bg-blue-100 text-blue-700 text-xs font-bold uppercase tracking-widest border border-blue-200">
              <BookOpen className="h-3.5 w-3.5" />
              {normalizedFramework?.toUpperCase()} Guidebook
            </div>
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
              Framework Fundamentals
            </h1>
          </div>
          <div className="text-sm font-semibold text-slate-500 bg-white px-4 py-2 rounded-xl border border-slate-200 shadow-sm">
            Slide {page + 1} of {slides.length}
          </div>
        </div>

        {/* Presentation Card */}
        <Card className="flex-1 bg-white border-slate-200 shadow-xl shadow-slate-200/40 rounded-2xl overflow-hidden flex flex-col min-h-[500px]">
          
          {/* Slide Header */}
          <div className="bg-slate-50/80 border-b border-slate-100 px-8 py-6 flex items-start gap-4">
            <div className="p-3 bg-white rounded-xl shadow-sm border border-slate-200 text-blue-600 shrink-0">
              <Info className="h-6 w-6" />
            </div>
            <h2 className="text-2xl font-bold text-slate-800 leading-tight pt-1">
              {slides[page]?.title}
            </h2>
          </div>

          {/* Slide Body */}
          <CardContent className="p-8 md:p-12 flex-1 overflow-y-auto">
            {/* The key={page} trick forces React to re-mount the div, triggering the Tailwind animate-in effect every time the page changes */}
            <div key={page} className="animate-in fade-in slide-in-from-right-4 duration-500">
              <div className="space-y-6 text-slate-600 text-[17px] leading-relaxed">
                {/* Splitting the text by double newlines to render proper paragraphs */}
                {slides[page]?.content.split('\n\n').map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>
            </div>
          </CardContent>

          {/* Pagination Controls */}
          <div className="bg-white border-t border-slate-100 px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-6">
            
            <div className="flex items-center gap-3 w-full sm:w-auto justify-center sm:justify-start">
              <Button
                variant="outline"
                onClick={prevPage}
                disabled={page === 0}
                className="h-11 px-5 rounded-xl border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4 mr-1" /> Previous
              </Button>
              <Button
                onClick={nextPage}
                disabled={page === slides.length - 1}
                className="h-11 px-5 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 border border-transparent font-semibold disabled:opacity-40 disabled:bg-slate-50 disabled:text-slate-400"
              >
                Next <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </div>

            {/* Dots Indicator */}
            <div className="flex items-center gap-2">
              {slides.map((_, i) => (
                <div
                  key={i}
                  className={cn(
                    "h-2 rounded-full transition-all duration-300",
                    i === page ? "w-8 bg-blue-600" : "w-2 bg-slate-200"
                  )}
                />
              ))}
            </div>

          </div>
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
          onClick={() => navigate(`/app/report/${id}/${normalizedFramework}/setup/select-disclosures`)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-6 sm:px-8 h-12 rounded-xl text-sm sm:text-base font-bold shadow-lg shadow-blue-600/20 transition-all group"
        >
          <span className="hidden sm:inline">Continue to Next Step</span>
          <span className="sm:hidden">Next Step</span>
          <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
        </Button>
      </div>

    </div>
  );
};

export default ReportInfoPage;