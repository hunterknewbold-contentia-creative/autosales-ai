import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth, signInWithGoogle, logout } from './firebase';
import { CarFront, LogOut } from 'lucide-react';
import VehicleForm from './components/VehicleForm';
import ListingGenerator from './components/ListingGenerator';
import Chatbot from './components/Chatbot';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [formData, setFormData] = useState<any>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setIsAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  if (!isAuthReady) {
    return (
      <div className="min-h-screen bg-zinc-50 flex items-center justify-center">
        <div className="animate-pulse flex flex-col items-center">
          <CarFront className="w-12 h-12 text-indigo-600 mb-4" />
          <p className="text-zinc-500 font-medium">Loading AutoSales AI...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-zinc-50 flex flex-col items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl shadow-xl border border-zinc-100 p-8 text-center">
          <div className="w-16 h-16 bg-indigo-100 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <CarFront className="w-8 h-8" />
          </div>
          <h1 className="text-3xl font-bold text-zinc-900 mb-2">AutoSales AI</h1>
          <p className="text-zinc-500 mb-8">
            Your intelligent assistant for generating high-converting vehicle listings.
          </p>
          <button
            onClick={signInWithGoogle}
            className="w-full flex items-center justify-center gap-3 bg-white border-2 border-zinc-200 hover:border-indigo-600 hover:bg-indigo-50 text-zinc-800 font-semibold py-3 px-6 rounded-xl transition-all"
          >
            <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" className="w-5 h-5" />
            Continue with Google
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 font-sans text-zinc-900">
      <header className="bg-white border-b border-zinc-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-600 text-white rounded-xl flex items-center justify-center shadow-sm">
              <CarFront className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold tracking-tight">AutoSales AI</h1>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3 hidden sm:flex">
              <img src={user.photoURL || ''} alt={user.displayName || 'User'} className="w-8 h-8 rounded-full border border-zinc-200" />
              <span className="text-sm font-medium text-zinc-700">{user.displayName}</span>
            </div>
            <button
              onClick={logout}
              className="p-2 text-zinc-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
              title="Sign Out"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5">
            <VehicleForm 
              onSubmit={setFormData} 
              isLoading={false} 
            />
          </div>
          
          <div className="lg:col-span-7">
            {formData ? (
              <ListingGenerator 
                formData={formData} 
                onComplete={() => setFormData(null)} 
              />
            ) : (
              <div className="h-full min-h-[400px] flex flex-col items-center justify-center bg-white rounded-2xl border border-zinc-200 border-dashed p-12 text-center">
                <div className="w-16 h-16 bg-zinc-100 text-zinc-400 rounded-full flex items-center justify-center mb-4">
                  <CarFront className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-medium text-zinc-900 mb-2">No Vehicle Selected</h3>
                <p className="text-zinc-500 max-w-sm">
                  Fill out the vehicle details and upload media on the left to generate an AI-powered listing.
                </p>
              </div>
            )}
          </div>
        </div>
      </main>

      <Chatbot />
    </div>
  );
}
