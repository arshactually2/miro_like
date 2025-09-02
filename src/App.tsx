import React, { useState, useEffect } from 'react';
import { Canvas } from './components/Canvas';
import { DarkModeToggle } from './components/DarkModeToggle';
import { parseVariableData, parseJSONData, parseCSVData } from './utils/dataParser';
import { Variable, Connection } from './types';
import { Upload, FileText, ArrowLeft } from 'lucide-react';

function App() {
  const [variables, setVariables] = useState<Variable[]>([]);
  const [connections, setConnections] = useState<Connection[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);

  // Sample data from the provided image
  const sampleData = `
  userInput	
  externalParam	
  configValue	
  systemInput	
  defaultValue	
  fixedValue	
  referenceValue	
  standardValue	
  dbTable	
  dbField	
  dataRecord	
  tableName	
  calculatedVar	userInput; defaultValue
  derivedVar	calculatedVar; dbTable
  finalVar	externalParam; derivedVar; dbField
  `;

  

  useEffect(() => {
    // Start with empty state to show menu
    // Check for saved dark mode preference
    const savedDarkMode = localStorage.getItem('darkMode');
    if (savedDarkMode) {
      setIsDarkMode(JSON.parse(savedDarkMode));
    }
  }, []);

  const resetToMenu = () => {
    setVariables([]);
    setConnections([]);
  };

  const toggleDarkMode = () => {
    const newDarkMode = !isDarkMode;
    setIsDarkMode(newDarkMode);
    localStorage.setItem('darkMode', JSON.stringify(newDarkMode));
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsLoading(true);
    const reader = new FileReader();
    
    reader.onload = (e) => {
      const content = e.target?.result as string;
      try {
        let parsedVars: Variable[], parsedConns: Connection[];
        
        if (file.name.endsWith('.json')) {
          const jsonData = JSON.parse(content);
          ({ variables: parsedVars, connections: parsedConns } = parseJSONData(jsonData));
        } else if (file.name.endsWith('.csv')) {
          ({ variables: parsedVars, connections: parsedConns } = parseCSVData(content));
        } else {
          // Default to text format
          ({ variables: parsedVars, connections: parsedConns } = parseVariableData(content));
        }
        
        setVariables(parsedVars);
        setConnections(parsedConns);
      } catch (error) {
        console.error('Error parsing file:', error);
        alert('Error parsing file. Please check the format.');
      } finally {
        setIsLoading(false);
      }
    };
    
    reader.readAsText(file);
  };

  if (variables.length === 0 && !isLoading) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${
        isDarkMode ? 'bg-gray-900' : 'bg-gray-50'
      }`}>
        <div className={`p-8 rounded-lg shadow-lg border max-w-md w-full mx-4 ${
          isDarkMode 
            ? 'bg-gray-800 border-gray-600 text-white' 
            : 'bg-white border-gray-300 text-gray-800'
        }`}>
          <div className="text-center mb-6">
            <FileText className="w-16 h-16 text-blue-400 mx-auto mb-4" />
            <h1 className={`text-2xl font-bold mb-2 ${
              isDarkMode ? 'text-white' : 'text-gray-800'
            }`}>Dependency Tree Visualizer</h1>
            <p className={isDarkMode ? 'text-gray-300' : 'text-gray-600'}>
              Upload your variable dependency data to create an interactive visualization
            </p>
          </div>
          
          <div className="space-y-4">
            <label className={`flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer transition-colors duration-200 ${
              isDarkMode 
                ? 'border-gray-600 bg-gray-700 hover:bg-gray-600' 
                : 'border-gray-300 bg-gray-50 hover:bg-gray-100'
            }`}>
              <div className="flex flex-col items-center justify-center">
                <Upload className={`w-8 h-8 mb-2 ${
                  isDarkMode ? 'text-gray-400' : 'text-gray-500'
                }`} />
                <p className={`text-sm ${
                  isDarkMode ? 'text-gray-300' : 'text-gray-600'
                }`}>Click to upload data file</p>
                <p className={`text-xs mt-1 ${
                  isDarkMode ? 'text-gray-400' : 'text-gray-500'
                }`}>Supports TXT, CSV, JSON formats</p>
              </div>
              <input 
                type="file" 
                className="hidden" 
                accept=".txt,.csv,.json"
                onChange={handleFileUpload}
              />
            </label>
            
            <button
              onClick={() => {
                const { variables: parsedVars, connections: parsedConns } = parseVariableData(sampleData);
                setVariables(parsedVars);
                setConnections(parsedConns);
              }}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg transition-colors duration-200"
            >
              Load Sample Data
            </button>
          </div>
          
          <div className={`mt-6 text-xs ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
            <p className="mb-2">Supported formats:</p>
            <div className="space-y-2">
              <div>
                <p className="font-medium">Text (.txt):</p>
                <code className={`block p-2 rounded text-xs ${
                  isDarkMode 
                    ? 'bg-gray-700 text-gray-300' 
                    : 'bg-gray-100 text-gray-700'
                }`}>
                  varName1&nbsp;&nbsp;&nbsp;&nbsp;dependency1; dependency2<br/>
                  varName2&nbsp;&nbsp;&nbsp;&nbsp;dependency1
                </code>
              </div>
              <div>
                <p className="font-medium">CSV (.csv):</p>
                <code className={`block p-2 rounded text-xs ${
                  isDarkMode 
                    ? 'bg-gray-700 text-gray-300' 
                    : 'bg-gray-100 text-gray-700'
                }`}>
                  variable,dependencies<br/>
                  varName1,"dep1; dep2"<br/>
                  varName2,"dep1"
                </code>
              </div>
              <div>
                <p className="font-medium">JSON (.json):</p>
                <code className={`block p-2 rounded text-xs ${
                  isDarkMode 
                    ? 'bg-gray-700 text-gray-300' 
                    : 'bg-gray-100 text-gray-700'
                }`}>
                  {`{"var1": ["dep1", "dep2"]}`}
                </code>
              </div>
            </div>
          </div>
        </div>
        <DarkModeToggle isDarkMode={isDarkMode} onToggle={toggleDarkMode} />
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${
        isDarkMode ? 'bg-gray-900' : 'bg-gray-50'
      }`}>
        <div className={`text-xl ${
          isDarkMode ? 'text-white' : 'text-gray-800'
        }`}>Loading visualization...</div>
        <DarkModeToggle isDarkMode={isDarkMode} onToggle={toggleDarkMode} />
      </div>
    );
  }

  return (
    <div className="relative">
      <button
        onClick={resetToMenu}
        className={`fixed top-6 left-6 z-30 font-medium py-2 px-4 rounded-lg shadow-lg border transition-colors duration-200 flex items-center gap-2 ${
          isDarkMode 
            ? 'bg-gray-800 hover:bg-gray-700 text-white border-gray-600' 
            : 'bg-white hover:bg-gray-50 text-gray-700 border-gray-300'
        }`}
      >
        <ArrowLeft size={18} />
        Back to Menu
      </button>
      <Canvas variables={variables} connections={connections} isDarkMode={isDarkMode} />
      <DarkModeToggle isDarkMode={isDarkMode} onToggle={toggleDarkMode} />
    </div>
  );
}

export default App;