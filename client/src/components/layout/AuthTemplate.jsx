import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";

const AuthTemplate = ({ title, children }) => {
  const navigate = useNavigate();

  return (
    <div className="w-full min-h-screen flex justify-center items-center py-8 bg-gray-50">
      <Card className="w-[22rem] sm:w-[30rem] md:w-[36rem] shadow-lg">
        <CardHeader>
          <CardTitle className="flex flex-col items-center justify-center">
            {/* You can replace this with your actual logo if you have one */}
            <div 
              onClick={() => navigate("/")} 
              className="font-bold text-2xl text-gray-800 mb-2 cursor-pointer"
            >
              RecyGlo
            </div>
            <p className="text-xl font-medium text-gray-700 tracking-wide">
              {title === "sign up" ? "Sign Up" : "Sign In"}
            </p>
          </CardTitle>
        </CardHeader>
        <CardContent className="w-full flex items-center justify-center px-6">
          {children}
        </CardContent>
        {/* We'll remove the dynamic footer for now since there is no sign-up page */}
        <CardFooter/>
      </Card>
    </div>
  );
};

export default AuthTemplate;