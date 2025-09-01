import React from 'react';
import { ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';

interface ZoomControlsProps {
  onZoomIn: () => void;
  onZoomOut: () => void;
  onReset: () => void;
  scale: number;
  isDarkMode: boolean;
}

export const ZoomControls: React.FC<ZoomControlsProps> = ({ 
  onZoomIn, 
  onZoomOut, 
  onReset, 
  scale,
  isDarkMode
}) => {
  return (
    <div className={`fixed bottom-6 left-6 flex flex-col gap-2 rounded-lg p-2 shadow-lg border ${
      isDarkMode 
        ? 'bg-gray-800 border-gray-600' 
        : 'bg-white border-gray-300'
    }`}>
      <button
        onClick={onZoomIn}
        className={`p-2 rounded transition-colors duration-200 ${
          isDarkMode 
            ? 'text-gray-300 hover:bg-gray-700' 
            : 'text-gray-700 hover:bg-gray-100'
        }`}
        title="Zoom In"
      >
        <ZoomIn size={20} />
      </button>
      
      <button
        onClick={onZoomOut}
        className={`p-2 rounded transition-colors duration-200 ${
          isDarkMode 
            ? 'text-gray-300 hover:bg-gray-700' 
            : 'text-gray-700 hover:bg-gray-100'
        }`}
        title="Zoom Out"
      >
        <ZoomOut size={20} />
      </button>
      
      <button
        onClick={onReset}
        className={`p-2 rounded transition-colors duration-200 ${
          isDarkMode 
            ? 'text-gray-300 hover:bg-gray-700' 
            : 'text-gray-700 hover:bg-gray-100'
        }`}
        title="Reset View"
      >
        <RotateCcw size={20} />
      </button>
      
      <div className={`text-xs text-center mt-1 ${
        isDarkMode ? 'text-gray-400' : 'text-gray-600'
      }`}>
        {Math.round(scale * 100)}%
      </div>
    </div>
  );
};