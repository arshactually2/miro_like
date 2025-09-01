import React, { useState, useEffect, useRef } from 'react';
import { Search, X } from 'lucide-react';
import { Variable } from '../types';

interface SearchBarProps {
  variables: Variable[];
  onVariableSelect: (variableId: string | null) => void;
  selectedVariable: string | null;
  isDarkMode: boolean;
}

export const SearchBar: React.FC<SearchBarProps> = ({ 
  variables, 
  onVariableSelect, 
  selectedVariable,
  isDarkMode
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredVariables, setFilteredVariables] = useState<Variable[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (searchTerm.trim()) {
      const filtered = variables.filter(variable =>
        variable.name.toLowerCase().includes(searchTerm.toLowerCase())
      ).slice(0, 10); // Limit to 10 results for performance
      setFilteredVariables(filtered);
      setShowDropdown(true);
      setHighlightedIndex(-1);
    } else {
      setFilteredVariables([]);
      setShowDropdown(false);
    }
  }, [searchTerm, variables]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!showDropdown || filteredVariables.length === 0) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setHighlightedIndex(prev => 
          prev < filteredVariables.length - 1 ? prev + 1 : 0
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setHighlightedIndex(prev => 
          prev > 0 ? prev - 1 : filteredVariables.length - 1
        );
        break;
      case 'Enter':
        e.preventDefault();
        if (highlightedIndex >= 0) {
          selectVariable(filteredVariables[highlightedIndex]);
        }
        break;
      case 'Escape':
        setShowDropdown(false);
        setHighlightedIndex(-1);
        break;
    }
  };

  const selectVariable = (variable: Variable) => {
    setSearchTerm(variable.name);
    setShowDropdown(false);
    onVariableSelect(variable.id);
  };

  const clearSearch = () => {
    setSearchTerm('');
    setShowDropdown(false);
    onVariableSelect(null);
    inputRef.current?.focus();
  };

  return (
    <div className="relative">
      <div className="relative">
        <Search className={`absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 ${
          isDarkMode ? 'text-gray-500' : 'text-gray-400'
        }`} />
        <input
          ref={inputRef}
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Search variables..."
          className={`w-64 pl-10 pr-10 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
            isDarkMode 
              ? 'bg-gray-800 border-gray-600 text-white placeholder-gray-400' 
              : 'bg-white border-gray-300 text-gray-800 placeholder-gray-500'
          }`}
        />
        {searchTerm && (
          <button
            onClick={clearSearch}
            className={`absolute right-3 top-1/2 transform -translate-y-1/2 ${
              isDarkMode 
                ? 'text-gray-500 hover:text-gray-300' 
                : 'text-gray-400 hover:text-gray-600'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {showDropdown && filteredVariables.length > 0 && (
        <div
          ref={dropdownRef}
          className={`absolute top-full left-0 right-0 mt-1 border rounded-lg shadow-lg max-h-60 overflow-y-auto z-50 ${
            isDarkMode 
              ? 'bg-gray-800 border-gray-600' 
              : 'bg-white border-gray-300'
          }`}
        >
          {filteredVariables.map((variable, index) => (
            <div
              key={variable.id}
              onClick={() => selectVariable(variable)}
              className={`px-4 py-2 cursor-pointer flex items-center justify-between ${
                index === highlightedIndex ? (
                  isDarkMode 
                    ? 'bg-blue-900 text-blue-300' 
                    : 'bg-blue-50 text-blue-700'
                ) : (
                  isDarkMode 
                    ? 'hover:bg-gray-700 text-white' 
                    : 'hover:bg-gray-50 text-gray-800'
                )
              }`}
            >
              <div>
                <div className="font-medium">{variable.name}</div>
                <div className={`text-xs ${
                  isDarkMode ? 'text-gray-400' : 'text-gray-500'
                }`}>
                  Level {variable.level} • {variable.type || 'Unknown'}
                </div>
              </div>
              {variable.dependencies.length > 0 && (
                <div className={`text-xs ${
                  isDarkMode ? 'text-gray-500' : 'text-gray-400'
                }`}>
                  {variable.dependencies.length} deps
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};