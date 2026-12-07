import React from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import OrderConfirmationPage from './components/__OrderConfirmationPreview';
import { CartProvider } from './context/CartContext';
createRoot(document.getElementById('root')).render(<CartProvider><div className="bg-white min-h-screen"><div className="bg-gray-100 px-4 py-2 text-center text-xs">UI PREVIEW · Fictional order · No payment was made</div><header className="border-b border-brand-border py-5 flex justify-center"><img src="/valerie.png" alt="VALERIÉ" className="w-40 h-auto" /></header><OrderConfirmationPage orderId="PREVIEW-ONLY" onNavigateHome={() => {}} onOpenTracking={() => {}} /></div></CartProvider>);
