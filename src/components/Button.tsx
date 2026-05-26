import React from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'light' | 'danger-outline';

interface ButtonProps {
  children: React.ReactNode;
  onClick?: (e: React.MouseEvent) => void;
  variant?: ButtonVariant;
  className?: string;
  disabled?: boolean;
  title?: string;
}

const Button = ({ 
  children, 
  onClick, 
  variant = 'primary', 
  className = '', 
  disabled = false,
  title = ''
}: ButtonProps) => {
  const baseStyles = "px-6 py-3 font-black text-xs uppercase tracking-wider flex items-center justify-center cursor-pointer transition-all rounded active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed";
  
  const variants = {
    primary: "bg-black text-white border-2 border-black hover:bg-gray-800",
    secondary: "bg-gray-700 text-white border-2 border-gray-700 hover:bg-gray-600",
    outline: "bg-white text-black border-2 border-black hover:bg-gray-100",
    ghost: "bg-transparent text-black hover:bg-gray-100",
    danger: "bg-red-600 text-white hover:bg-red-700",
    light: "bg-gray-100 text-gray-600 border-2 border-gray-100 hover:bg-gray-200",
    'danger-outline': "bg-white text-red-600 border-2 border-red-600 hover:bg-red-50"
  };

  return (
    <button 
      onClick={onClick} 
      className={`${baseStyles} ${variants[variant]} ${className}`}
      disabled={disabled}
      title={title}
    >
      {children}
    </button>
  );
};

export default Button;
