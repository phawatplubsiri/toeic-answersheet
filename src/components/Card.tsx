import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}

const Card = ({ children, className = '', onClick }: CardProps) => (
  <div 
    onClick={onClick}
    className={`border-2 border-black p-6 rounded bg-white shadow-[6px_6px_0px_rgba(0,0,0,0.05)] transition-all ${onClick ? 'cursor-pointer hover:-translate-x-0.5 hover:-translate-y-0.5' : ''} ${className}`}
  >
    {children}
  </div>
);

export default Card;
