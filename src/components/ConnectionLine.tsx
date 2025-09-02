import React from 'react';
import { Variable } from '../types';

interface ConnectionLineProps {
  from: Variable;
  to: Variable;
  isDirectHighlighted: boolean;
  isIndirectHighlighted: boolean;
  isChildHighlighted: boolean;
  isIndirectChildHighlighted: boolean;
  showConnectionLines: boolean;
}

export const ConnectionLine: React.FC<ConnectionLineProps> = ({ 
  from, 
  to, 
  isDirectHighlighted, 
  isIndirectHighlighted, 
  isChildHighlighted, 
  isIndirectChildHighlighted,
  showConnectionLines
}) => {
  const getPath = () => {
    const startX = from.x;
    let startY: number;
    let endY: number;
    
    // Handle starting position based on source variable type
    if (from.category && from.category !== 'tree') {
      // Category variables are smaller, start from bottom
      startY = from.y + 20; // Half height of category variable
    } else {
      // Tree variables start from bottom
      startY = from.y + 30;
    }
    
    // Handle ending position based on target variable type
    if (to.category && to.category !== 'tree') {
      // Category variables are smaller, end at top
      endY = to.y - 20; // Half height of category variable
    } else {
      // Tree variables end at top
      endY = to.y - 30;
    }
    
    const endX = to.x;
    const midY = (startY + endY) / 2;
    
    return `M ${startX} ${startY} Q ${startX} ${midY} ${endX} ${endY}`;
  };

  const getStrokeColor = () => {
    // If toggle is off, show gray lines unless highlighted
    if (!showConnectionLines) {
      if (isDirectHighlighted) return '#ef4444'; // red-500
      if (isIndirectHighlighted) return '#22c55e'; // green-500
      if (isChildHighlighted) return '#eab308'; // yellow-500
      if (isIndirectChildHighlighted) return '#ec4899'; // pink-500
      return '#9ca3af'; // gray-400
    }
    
    // If toggle is on, show colored lines based on highlighting
    if (isDirectHighlighted) return '#ef4444'; // red-500
    if (isIndirectHighlighted) return '#22c55e'; // green-500
    if (isChildHighlighted) return '#eab308'; // yellow-500
    if (isIndirectChildHighlighted) return '#ec4899'; // pink-500
    return '#9ca3af'; // gray-400
  };

  const getStrokeWidth = () => {
    if (isDirectHighlighted) return '3';
    if (isIndirectHighlighted) return '2.5';
    if (isChildHighlighted) return '3';
    if (isIndirectChildHighlighted) return '2.5';
    return '2';
  };

  const getOpacity = () => {
    // If toggle is off, only show lines when highlighted
    if (!showConnectionLines) {
      if (isDirectHighlighted || isIndirectHighlighted || isChildHighlighted || isIndirectChildHighlighted) {
        return 1;
      }
      return 0; // Hide non-highlighted lines when toggle is off
    }
    
    // If toggle is on, show all lines with normal opacity
    if (isDirectHighlighted) return 1;
    if (isIndirectHighlighted) return 0.8;
    if (isChildHighlighted) return 1;
    if (isIndirectChildHighlighted) return 0.8;
    return 0.6;
  };

  return (
    <path
      d={getPath()}
      fill="none"
      stroke={getStrokeColor()}
      strokeWidth={getStrokeWidth()}
      className="transition-all duration-300"
      opacity={getOpacity()}
    />
  );
};