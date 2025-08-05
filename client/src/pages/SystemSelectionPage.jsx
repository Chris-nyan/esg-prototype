import React from 'react';
import { Link } from 'react-router-dom';

// NOTE: You would import your images here from the 'src/assets' folder
// import logo from '../assets/logo.png';
// import esgIcon from '../assets/esg.png';

const suites = [
  {
    title: 'ESG Solution & Reporting',
    description: 'Track, manage, and report your Environmental, Social, and Governance (ESG) performance...',
    // icon: esgIcon,
    link: '/app/materiality-assessment' // Link to the protected part of the app
  },
  // Add other suites here if needed
];

const SystemSelectionPage = () => {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center py-10 px-4">
      <header className="mb-8">
        {/* <img src={logo} alt="RecyGlo Logo" className="h-12" /> */}
        <h1 className="text-3xl font-bold">RecyGlo</h1>
      </header>

      <main className="w-full max-w-7xl">
        <h2 className="text-2xl font-bold text-center text-gray-700 mb-8">ESG Suite Selection</h2>
        
        <div className="flex justify-center">
          {suites.map((suite) => (
            <div key={suite.title} className="bg-white rounded-2xl p-6 shadow-lg border border-gray-200 flex flex-col text-center max-w-sm">
              <div className="flex justify-center mb-4 h-32">
                {/* <img src={suite.icon} alt={`${suite.title} icon`} className="h-full object-contain" /> */}
                <div className="h-full w-full bg-gray-200 rounded-md flex items-center justify-center">Icon</div>
              </div>
              <h3 className="text-xl font-bold text-gray-800 mb-2">{suite.title}</h3>
              <p className="text-gray-600 mb-6 flex-grow">{suite.description}</p>
              <Link to={suite.link} className="mt-auto w-full bg-green-600 text-white font-semibold py-3 px-6 rounded-lg hover:bg-green-700 transition-colors">
                Start Assessment
              </Link>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
};

export default SystemSelectionPage;