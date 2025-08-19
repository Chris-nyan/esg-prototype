import React, { useState } from 'react';
import axios from 'axios';
import api from '@/services/api'; // Make sure this path is correct

import { useNavigate, Link } from 'react-router-dom';

// Import the UI components from shadcn/ui
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Phone } from 'lucide-react'; // Import an icon for the contact button

const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    try {
<<<<<<< Updated upstream
      const response = await axios.post('http://localhost:3001/api/auth/login', { email, password });
      localStorage.setItem('token', response.data.token);
      navigate('/app');
=======
      // const response = await axios.post(`${import.meta.env.VITE_API_URL}/api/auth/login`, { email, password });
      const response = await api.post('/api/auth/login', { email, password });

      if (response.data?.token) {
        localStorage.setItem('token', response.data.token);
        navigate('/app');
      } else {
        throw new Error("No token in response");
      }
>>>>>>> Stashed changes
    } catch (err) {
      console.error("Login failed:", err);
      setError('Failed to log in. Please check your credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
<<<<<<< Updated upstream
    <div 
      className="min-h-screen w-full bg-white" // Removed background image for a solid white background
=======
    <div
      className="min-h-screen w-full bg-white"
>>>>>>> Stashed changes
    >
      {/* Top Header */}
      <header className="absolute top-0 left-0 p-6">
        {/* Replace with your actual logo */}
        <h1 className="text-2xl font-bold text-gray-800">RecyGlo</h1>
      </header>

      <div className="min-h-screen w-full flex items-center justify-center p-4">
        <div className="w-full max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 items-center gap-16">

          {/* Left Side: Illustration and Text */}
          <div className="text-center md:text-left">
            <div className="mb-8">
              <img
                src="https://accounts.esg.recyglo.com/assets/assets.DPN6YpUl.png"
                alt="Sustainability Illustration"
                className="h-auto w-full max-w-lg mx-auto" // Slightly larger illustration
              />
            </div>
            <h1 className="text-3xl font-bold text-gray-800 mb-4">
              Enabling companies to collect, evaluate and share sustainability data through easy-to-use software
            </h1>
            <p className="text-gray-600">
              Organizations use Recyglo's technology to future-proof their business models and accelerate growth, while contributing to a better future.
            </p>
          </div>

          {/* Right Side: Login Form */}
          <div className="w-full flex flex-col items-center">
            {/* Made the card larger with max-w-lg and increased padding with p-10 */}
            <Card className="w-full max-w-lg mx-auto shadow-2xl rounded-2xl p-4 sm:p-6 md:p-8">
              <CardHeader className="text-left">
                <CardTitle className="text-3xl">Login</CardTitle>
                <CardDescription>
                  Don't have an account yet?{" "}
                  <span className="text-green-600 font-semibold cursor-pointer hover:underline">Sign up</span>
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="grid gap-2">
                    <Label htmlFor="email" className="text-base">Email Address</Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="Enter your email address"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className={`h-12 text-base ${error ? "border-red-500" : ""}`}
                    />
                    {error && <p className="text-red-500 text-sm mt-1">Please enter your email address</p>}
                  </div>
                  <div className="grid gap-2">
                    <div className="flex items-center">
                      <Label htmlFor="password" className="text-base">Password</Label>
                      <Link to="#" className="ml-auto inline-block text-sm text-green-600 hover:underline">
                        Forgot Password
                      </Link>
                    </div>
                    <Input
                      id="password"
                      type="password"
                      placeholder="Enter your password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="h-12 text-base"
                    />
                  </div>
<<<<<<< Updated upstream
=======

                  {/* --- THIS IS THE FIX --- */}
                  {/* This now displays the correct error message from the state */}
                  {error && <p className="text-red-500 text-sm text-center">{error}</p>}

>>>>>>> Stashed changes
                  <Button type="submit" className="w-full h-12 text-base bg-gray-300 text-gray-600 hover:bg-gray-400" disabled={isLoading}>
                    {isLoading ? 'Logging in...' : 'Login'}
                  </Button>
                </form>
              </CardContent>
            </Card>
            <Button variant="outline" className="mt-8 h-12 px-6">
              <Phone className="mr-2 h-4 w-4" /> Contact us
            </Button>
          </div>

        </div>
      </div>
    </div>
  );
};

export default LoginPage;
