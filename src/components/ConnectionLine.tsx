import React from 'react';
import { Variable } from '../types';

interface ConnectionLineProps {
  from: Variable;
  to: Variable;
  isDirectHighlighted: boolean;
  isIndirectHighlighted: boolean;
  isChildHighlighted: boolean;
  isIndirectChildHighlighted: boolean;
}

export const ConnectionLine: React.FC<ConnectionLineProps> = ({ 
  from, 
  to, 
  isDirectHighlighted, 
  isIndirectHighlighted, 
  isChildHighlighted, 
  isIndirectChildHighlighted 
}) => {
  const getPath = () => {
    const startX = from.x;
    const startY = from.y + 30; // Start from bottom of source node
    const endX = to.x;
    const endY = to.y - 30; // End at top of target node
    
    const midY = (startY + endY) / 2;
    
    return `M ${startX} ${startY} Q ${startX} ${midY} ${endX} ${endY}`;
  };

  const getStrokeColor = () => {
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