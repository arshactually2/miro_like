import React, { useState, useRef, useCallback, useEffect } from 'react';
import { useMemo } from 'react';
import { Variable, Connection, ViewBox } from '../types';
import { VariableNode } from './VariableNode';
import { ConnectionLine } from './ConnectionLine';
import { ZoomControls } from './ZoomControls';
import { SearchBar } from './SearchBar';

interface CanvasProps {
  variables: Variable[];
  connections: Connection[];
  isDarkMode: boolean;
}

export const Canvas: React.FC<CanvasProps> = ({ variables, connections, isDarkMode }) => {
  const [viewBox, setViewBox] = useState<ViewBox>({ x: 0, y: 0, scale: 1 });
  const [hoveredVariable, setHoveredVariable] = useState<string | null>(null);
  const [searchedVariable, setSearchedVariable] = useState<string | null>(null);
  const [clickedVariable, setClickedVariable] = useState<string | null>(null);
  const [showIndirectDependencies, setShowIndirectDependencies] = useState<boolean>(true);
  const [showChildren, setShowChildren] = useState<boolean>(true);
  const [showCategories, setShowCategories] = useState<boolean>(true);
  const [showConnectionLines, setShowConnectionLines] = useState<boolean>(true);
  const [filterCategoriesByParents, setFilterCategoriesByParents] = useState<boolean>(true);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const svgRef = useRef<SVGSVGElement>(null);

  // Memoize variable map for performance
  const variableMap = useMemo(() => 
    new Map(variables.map(v => [v.id, v])), 
    [variables]
  );



  // Memoize children map for performance
  const childrenMap = useMemo(() => {
    const map = new Map<string, string[]>();
    
    // Initialize all variables with empty arrays
    variables.forEach(variable => {
      map.set(variable.id, []);
    });
    
    // Build children relationships from connections
    connections.forEach(connection => {
      const children = map.get(connection.from) || [];
      children.push(connection.to);
      map.set(connection.from, children);
    });
    
    return map;
  }, [variables, connections]);

  // Function to find all parent dependencies (including indirect ones) of a variable
  const findAllParentDependencies = useCallback((variableId: string): Set<string> => {
    const allParents = new Set<string>();
    const visited = new Set<string>();
    
    const findParents = (varId: string) => {
      if (visited.has(varId)) return; // Prevent infinite loops
      visited.add(varId);
      
      const variable = variableMap.get(varId);
      if (!variable) return;
      
      // Add all direct dependencies as parents
      variable.dependencies.forEach(depId => {
        allParents.add(depId);
        // Recursively find parents of this dependency
        findParents(depId);
      });
    };
    
    findParents(variableId);
    return allParents;
  }, [variableMap]);

  // Memoize parent dependencies for the currently selected variable
  const selectedVariableParents = useMemo(() => {
    const activeVariable = searchedVariable || clickedVariable;
    if (!activeVariable) return new Set<string>();
    
    return findAllParentDependencies(activeVariable);
  }, [searchedVariable, clickedVariable, findAllParentDependencies]);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    const newScale = Math.max(0.1, Math.min(3, viewBox.scale * delta));
    
    if (svgRef.current) {
      const rect = svgRef.current.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;
      
      const worldX = (mouseX - rect.width / 2) / viewBox.scale + viewBox.x;
      const worldY = (mouseY - rect.height / 2) / viewBox.scale + viewBox.y;
      
      setViewBox({
        x: worldX - (mouseX - rect.width / 2) / newScale,
        y: worldY - (mouseY - rect.height / 2) / newScale,
        scale: newScale
      });
    }
  }, [viewBox]);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button === 0) { // Left mouse button
      setIsDragging(true);
      setDragStart({ x: e.clientX, y: e.clientY });
    }
  }, []);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (isDragging) {
      const deltaX = (e.clientX - dragStart.x) / viewBox.scale;
      const deltaY = (e.clientY - dragStart.y) / viewBox.scale;
      
      setViewBox(prev => ({
        ...prev,
        x: prev.x - deltaX,
        y: prev.y - deltaY
      }));
      
      setDragStart({ x: e.clientX, y: e.clientY });
    }
  }, [isDragging, dragStart, viewBox.scale]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  const zoomIn = useCallback(() => {
    setViewBox(prev => ({ ...prev, scale: Math.min(3, prev.scale * 1.2) }));
  }, []);

  const zoomOut = useCallback(() => {
    setViewBox(prev => ({ ...prev, scale: Math.max(0.1, prev.scale / 1.2) }));
  }, []);

  const resetView = useCallback(() => {
    setViewBox({ x: 0, y: 0, scale: 1 });
  }, []);

  const centerOnVariable = useCallback((variableId: string) => {
    const variable = variableMap.get(variableId);
    if (!variable) return;
    
    setViewBox({
      x: variable.x,
      y: variable.y,
      scale: 1.5
    });
  }, [variableMap]);

  const getHighlightedDependencies = useMemo(() => {
    const activeVariable = searchedVariable || clickedVariable || hoveredVariable;
    if (!activeVariable) return { 
      direct: new Set<string>(), 
      indirect: new Set<string>(),
      children: new Set<string>(),
      indirectChildren: new Set<string>()
    };
    
    const variable = variableMap.get(activeVariable);
    if (!variable) return { 
      direct: new Set<string>(), 
      indirect: new Set<string>(),
      children: new Set<string>(),
      indirectChildren: new Set<string>()
    };
    
    const directDependencies = new Set<string>();
    const indirectDependencies = showIndirectDependencies ? new Set<string>() : new Set<string>();
    const directChildren = showChildren ? new Set<string>() : new Set<string>();
    const indirectChildren = showChildren ? new Set<string>() : new Set<string>();
    
    // Add the active variable itself
    directDependencies.add(activeVariable);
    
    // Add direct dependencies
    variable.dependencies.forEach(dep => {
      directDependencies.add(dep);
    });
    
    // Add direct children if enabled
    if (showChildren) {
      const children = childrenMap.get(activeVariable) || [];
      children.forEach(child => {
        directChildren.add(child);
      });
      
      // Find indirect children (children of children)
      const findIndirectChildren = (varId: string, visited = new Set<string>()) => {
        if (visited.has(varId)) return; // Prevent infinite loops
        visited.add(varId);
        
        const children = childrenMap.get(varId) || [];
        children.forEach(childId => {
          if (!directChildren.has(childId) && childId !== activeVariable) {
            indirectChildren.add(childId);
            findIndirectChildren(childId, visited);
          }
        });
      };
      
      // Find indirect children for each direct child
      Array.from(directChildren).forEach(child => {
        findIndirectChildren(child);
      });
    }
    
    // Only find indirect dependencies if the toggle is enabled
    if (showIndirectDependencies) {
      // Find indirect dependencies (dependencies of dependencies)
      const findIndirectDependencies = (varId: string, visited = new Set<string>()) => {
        if (visited.has(varId)) return; // Prevent infinite loops
        visited.add(varId);
        
        const currentVar = variableMap.get(varId);
        if (!currentVar) return;
        
        currentVar.dependencies.forEach(depId => {
          if (!directDependencies.has(depId) && depId !== activeVariable) {
            indirectDependencies.add(depId);
            findIndirectDependencies(depId, visited);
          }
        });
      };
      
      // Find indirect dependencies for each direct dependency
      variable.dependencies.forEach(dep => {
        findIndirectDependencies(dep);
      });
    }
    
    return { 
      direct: directDependencies, 
      indirect: indirectDependencies,
      children: directChildren,
      indirectChildren: indirectChildren
    };
  }, [searchedVariable, clickedVariable, hoveredVariable, variableMap, showIndirectDependencies, showChildren, childrenMap]);

  const handleVariableSelect = useCallback((variableId: string | null) => {
    setSearchedVariable(variableId);
    setClickedVariable(null); // Clear clicked when searching
    if (variableId) {
      centerOnVariable(variableId);
    }
  }, [centerOnVariable]);

  const handleVariableClick = useCallback((variableId: string) => {
    if (clickedVariable === variableId) {
      // If clicking the same variable, unpin it
      setClickedVariable(null);
    } else {
      // Pin the new variable and clear search
      setClickedVariable(variableId);
      setSearchedVariable(null);
    }
  }, [clickedVariable]);

  // Only render visible connections for performance
  const visibleConnections = useMemo(() => {
    const viewportBounds = {
      left: viewBox.x - (window.innerWidth / 2) / viewBox.scale - 200,
      right: viewBox.x + (window.innerWidth / 2) / viewBox.scale + 200,
      top: viewBox.y - (window.innerHeight / 2) / viewBox.scale - 200,
      bottom: viewBox.y + (window.innerHeight / 2) / viewBox.scale + 200
    };

    return connections.filter(connection => {
      const fromVar = variableMap.get(connection.from);
      const toVar = variableMap.get(connection.to);
      if (!fromVar || !toVar) return false;
      
      // Check if both variables are visible (considering category toggle and parent filtering)
      const fromIsCategory = fromVar.category && fromVar.category !== 'tree';
      const toIsCategory = toVar.category && toVar.category !== 'tree';
      
      let fromVisible = !fromIsCategory || showCategories;
      let toVisible = !toIsCategory || showCategories;
      
      // If categories are enabled and a variable is selected, check parent filtering
      if (showCategories && filterCategoriesByParents) {
        const activeVariable = searchedVariable || clickedVariable;
        if (activeVariable) {
          if (fromIsCategory) {
            fromVisible = selectedVariableParents.has(fromVar.id);
          }
          if (toIsCategory) {
            toVisible = selectedVariableParents.has(toVar.id);
          }
        }
      }
      
      if (!fromVisible || !toVisible) return false;
      
      // Check viewport bounds
      return (fromVar.x >= viewportBounds.left && fromVar.x <= viewportBounds.right &&
              fromVar.y >= viewportBounds.top && fromVar.y <= viewportBounds.bottom) ||
             (toVar.x >= viewportBounds.left && toVar.x <= viewportBounds.right &&
              toVar.y >= viewportBounds.top && toVar.y <= viewportBounds.bottom);
    });
  }, [connections, viewBox, variableMap, showCategories, filterCategoriesByParents, selectedVariableParents, searchedVariable, clickedVariable]);

  // Only render visible variables for performance
  const visibleVariables = useMemo(() => {
    const viewportBounds = {
      left: viewBox.x - (window.innerWidth / 2) / viewBox.scale - 200,
      right: viewBox.x + (window.innerWidth / 2) / viewBox.scale + 200,
      top: viewBox.y - (window.innerHeight / 2) / viewBox.scale - 200,
      bottom: viewBox.y + (window.innerHeight / 2) / viewBox.scale + 200
    };

    return variables.filter(variable => {
      // Filter by viewport bounds
      const inViewport = variable.x >= viewportBounds.left && variable.x <= viewportBounds.right &&
                        variable.y >= viewportBounds.top && variable.y <= viewportBounds.bottom;
      
      // Filter by category visibility
      const isCategoryVariable = variable.category && variable.category !== 'tree';
      const shouldShowCategory = !isCategoryVariable || showCategories;
      
      // If categories are enabled and this is a category variable, check if it's a parent of selected variable
      if (isCategoryVariable && showCategories && filterCategoriesByParents) {
        const activeVariable = searchedVariable || clickedVariable;
        if (activeVariable) {
          // Only show category variables that are parents of the selected variable
          const isParentOfSelected = selectedVariableParents.has(variable.id);
          return inViewport && isParentOfSelected;
        }
      }
      
      return inViewport && shouldShowCategory;
    });
  }, [variables, viewBox, showCategories, filterCategoriesByParents, selectedVariableParents, searchedVariable, clickedVariable]);

  useEffect(() => {
    const handleGlobalMouseUp = () => setIsDragging(false);
    document.addEventListener('mouseup', handleGlobalMouseUp);
    return () => document.removeEventListener('mouseup', handleGlobalMouseUp);
  }, []);

  return (
    <div className={`relative w-full h-screen overflow-hidden ${
      isDarkMode ? 'bg-gray-900' : 'bg-gray-50'
    }`}>
      <div className="fixed top-6 right-6 z-10">
        <SearchBar
          variables={variables}
          onVariableSelect={handleVariableSelect}
          selectedVariable={searchedVariable}
          isDarkMode={isDarkMode}
        />
      </div>
      
      <div className={`fixed bottom-6 right-20 z-10 p-3 rounded-lg shadow-lg border ${
        isDarkMode 
          ? 'bg-gray-800 border-gray-600' 
          : 'bg-white border-gray-300'
      }`}>
        <label className="flex items-center cursor-pointer mb-2">
          <input
            type="checkbox"
            checked={showCategories}
            onChange={(e) => setShowCategories(e.target.checked)}
            className="mr-2 w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 focus:ring-2"
          />
          <span className={`text-sm font-medium ${
            isDarkMode ? 'text-white' : 'text-gray-800'
          }`}>
            Show Categories
          </span>
        </label>
        <label className="flex items-center cursor-pointer mb-2">
          <input
            type="checkbox"
            checked={showIndirectDependencies}
            onChange={(e) => setShowIndirectDependencies(e.target.checked)}
            className="mr-2 w-4 h-4 text-green-600 bg-gray-100 border-gray-300 rounded focus:ring-green-500 focus:ring-2"
          />
          <span className={`text-sm font-medium ${
            isDarkMode ? 'text-white' : 'text-gray-800'
          }`}>
            Show Indirect Dependencies
          </span>
        </label>
        <label className="flex items-center cursor-pointer mb-2">
          <input
            type="checkbox"
            checked={showChildren}
            onChange={(e) => setShowChildren(e.target.checked)}
            className="mr-2 w-4 h-4 text-yellow-600 bg-gray-100 border-gray-300 rounded focus:ring-yellow-500 focus:ring-2"
          />
          <span className={`text-sm font-medium ${
            isDarkMode ? 'text-white' : 'text-gray-800'
          }`}>
            Show Children
          </span>
        </label>
        <label className="flex items-center cursor-pointer mb-2">
          <input
            type="checkbox"
            checked={showConnectionLines}
            onChange={(e) => setShowConnectionLines(e.target.checked)}
            className="mr-2 w-4 h-4 text-purple-600 bg-gray-100 border-gray-300 rounded focus:ring-purple-500 focus:ring-2"
          />
          <span className={`text-sm font-medium ${
            isDarkMode ? 'text-white' : 'text-gray-800'
          }`}>
            Show Connection Lines
          </span>
        </label>
        <label className="flex items-center cursor-pointer">
          <input
            type="checkbox"
            checked={filterCategoriesByParents}
            onChange={(e) => setFilterCategoriesByParents(e.target.checked)}
            className="mr-2 w-4 h-4 text-orange-600 bg-gray-100 border-gray-300 rounded focus:ring-orange-500 focus:ring-2"
          />
          <span className={`text-sm font-medium ${
            isDarkMode ? 'text-white' : 'text-gray-800'
          }`}>
            Filter Categories by Parents
          </span>
        </label>
      </div>
      
      <svg
        ref={svgRef}
        className="w-full h-full cursor-grab active:cursor-grabbing"
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
      >
        <g transform={`translate(${window.innerWidth/2}, ${window.innerHeight/2}) scale(${viewBox.scale}) translate(${-viewBox.x}, ${-viewBox.y})`}>
          {/* Render category background boxes */}
          {showCategories && ['inputs', 'constants', 'database'].map((categoryName, index) => {
            const activeVariable = searchedVariable || clickedVariable;
            let categoryVars = variables.filter(v => v.category === categoryName);
            
            // If a variable is selected and parent filtering is enabled, only show category variables that are parents
            if (activeVariable && filterCategoriesByParents) {
              categoryVars = categoryVars.filter(v => selectedVariableParents.has(v.id));
            }
            
            if (categoryVars.length === 0) return null;
            
            const x = index * 1000 + 500; // Center of each category section (1000px spacing)
            const y = 20; // Above the category variables
            
            // Calculate the bounds of the category section
            const categoryBounds = {
              left: Math.min(...categoryVars.map(v => v.x - 50)),
              right: Math.max(...categoryVars.map(v => v.x + 50)),
              top: Math.min(...categoryVars.map(v => v.y - 20)),
              bottom: Math.max(...categoryVars.map(v => v.y + 20))
            };
            
            const padding = 40;
            const boxWidth = categoryBounds.right - categoryBounds.left + padding * 2;
            const boxHeight = categoryBounds.bottom - categoryBounds.top + padding * 2;
            
            return (
              <g key={`background-${categoryName}`}>
                {/* Background box */}
                <rect
                  x={categoryBounds.left - padding}
                  y={categoryBounds.top - padding}
                  width={boxWidth}
                  height={boxHeight}
                  rx="15"
                  ry="15"
                  fill={categoryName === 'inputs' ? '#dbeafe' : categoryName === 'constants' ? '#f3e8ff' : '#cffafe'}
                  stroke={categoryName === 'inputs' ? '#3b82f6' : categoryName === 'constants' ? '#8b5cf6' : '#06b6d4'}
                  strokeWidth="2"
                  strokeDasharray="5,5"
                  opacity="0.3"
                  className="transition-all duration-300"
                />
                
                {/* Category header */}
                <rect
                  x={x - 150}
                  y={y - 25}
                  width="300"
                  height="50"
                  rx="25"
                  ry="25"
                  fill={categoryName === 'inputs' ? '#1e40af' : categoryName === 'constants' ? '#5b21b6' : '#0e7490'}
                  stroke={categoryName === 'inputs' ? '#3b82f6' : categoryName === 'constants' ? '#8b5cf6' : '#06b6d4'}
                  strokeWidth="2"
                  className="transition-all duration-300"
                />
                <text
                  x={x}
                  y={y + 5}
                  textAnchor="middle"
                  className="fill-white text-lg font-bold pointer-events-none"
                  style={{ fontSize: '16px', textTransform: 'uppercase' }}
                >
                  {categoryName}
                </text>
                <text
                  x={x}
                  y={y + 20}
                  textAnchor="middle"
                  className="fill-white text-xs opacity-80 pointer-events-none"
                  style={{ fontSize: '10px' }}
                >
                  {categoryVars.length} variables
                </text>
              </g>
            );
          })}
          
          {/* Render separator line between categories and tree */}
          {showCategories && (() => {
            const activeVariable = searchedVariable || clickedVariable;
            let categoryVars = variables.filter(v => v.category && v.category !== 'tree');
            
            // If a variable is selected and parent filtering is enabled, only show category variables that are parents
            if (activeVariable && filterCategoriesByParents) {
              categoryVars = categoryVars.filter(v => selectedVariableParents.has(v.id));
            }
            
            if (categoryVars.length === 0) return null;
            
            const maxCategoryY = Math.max(...categoryVars.map(v => v.y + 20));
            const separatorY = maxCategoryY + 100; // 100px buffer after categories
            
            return (
              <g key="separator">
                {/* Separator line */}
                <line
                  x1="100"
                  y1={separatorY}
                  x2="2800"
                  y2={separatorY}
                  stroke="#9ca3af"
                  strokeWidth="3"
                  strokeDasharray="10,5"
                  opacity="0.6"
                />
                {/* Separator label */}
                <rect
                  x="50"
                  y={separatorY - 15}
                  width="120"
                  height="30"
                  rx="15"
                  ry="15"
                  fill="#6b7280"
                  stroke="#9ca3af"
                  strokeWidth="1"
                />
                <text
                  x="110"
                  y={separatorY + 5}
                  textAnchor="middle"
                  className="fill-white text-sm font-medium pointer-events-none"
                  style={{ fontSize: '12px' }}
                >
                  DEPENDENCY TREE
                </text>
                {/* Tree section background */}
                <rect
                  x="100"
                  y={separatorY + 20}
                  width="2700"
                  height="800"
                  rx="15"
                  ry="15"
                  fill="#f8fafc"
                  stroke="#e2e8f0"
                  strokeWidth="2"
                  opacity="0.3"
                />
              </g>
            );
          })()}
          
          {/* Render connection lines */}
          {visibleConnections.map((connection, index) => {
            const fromVar = variableMap.get(connection.from);
            const toVar = variableMap.get(connection.to);
            if (!fromVar || !toVar) return null;
            
            const isDirectHighlighted = getHighlightedDependencies.direct.has(connection.from) && getHighlightedDependencies.direct.has(connection.to);
            const isIndirectHighlighted = !isDirectHighlighted && (
              (getHighlightedDependencies.direct.has(connection.to) && getHighlightedDependencies.indirect.has(connection.from)) ||
              (getHighlightedDependencies.indirect.has(connection.from) && getHighlightedDependencies.indirect.has(connection.to))
            );
            const isChildHighlighted = !isDirectHighlighted && !isIndirectHighlighted && (
              (getHighlightedDependencies.direct.has(connection.from) && getHighlightedDependencies.children.has(connection.to)) ||
              (getHighlightedDependencies.children.has(connection.from) && getHighlightedDependencies.children.has(connection.to))
            );
            const isIndirectChildHighlighted = !isDirectHighlighted && !isIndirectHighlighted && !isChildHighlighted && (
              (getHighlightedDependencies.children.has(connection.from) && getHighlightedDependencies.indirectChildren.has(connection.to)) ||
              (getHighlightedDependencies.indirectChildren.has(connection.from) && getHighlightedDependencies.indirectChildren.has(connection.to))
            );
            
            return (
              <ConnectionLine
                key={`${connection.from}-${connection.to}-${index}`}
                from={fromVar}
                to={toVar}
                isDirectHighlighted={isDirectHighlighted}
                isIndirectHighlighted={isIndirectHighlighted}
                isChildHighlighted={isChildHighlighted}
                isIndirectChildHighlighted={isIndirectChildHighlighted}
                showConnectionLines={showConnectionLines}
              />
            );
          })}
          
          {/* Render nodes */}
          {visibleVariables.map(variable => (
            <VariableNode
              key={variable.id}
              variable={variable}
              isDirectDependency={getHighlightedDependencies.direct.has(variable.id)}
              isIndirectDependency={getHighlightedDependencies.indirect.has(variable.id)}
              isDirectChild={getHighlightedDependencies.children.has(variable.id)}
              isIndirectChild={getHighlightedDependencies.indirectChildren.has(variable.id)}
              onHover={setHoveredVariable}
              onClick={handleVariableClick}
            />
          ))}
        </g>
      </svg>
      
      <ZoomControls
        onZoomIn={zoomIn}
        onZoomOut={zoomOut}
        onReset={resetView}
        scale={viewBox.scale}
        isDarkMode={isDarkMode}
      />
      
      {(hoveredVariable || searchedVariable || clickedVariable) && (
        <div className={`fixed top-20 left-6 p-4 rounded-lg shadow-lg border max-w-sm z-10 ${
          isDarkMode 
            ? 'bg-gray-800 text-white border-gray-600' 
            : 'bg-white text-gray-800 border-gray-300'
        }`}>
          <h3 className="font-semibold text-lg mb-2">
            {(searchedVariable || clickedVariable || hoveredVariable)?.replace('var', '')} 
            <span className={`text-sm ml-2 ${
              isDarkMode ? 'text-gray-400' : 'text-gray-500'
            }`}>
              (Level {variableMap.get(searchedVariable || clickedVariable || hoveredVariable!)?.level})
            </span>
          </h3>
          {(searchedVariable || clickedVariable) && showCategories && filterCategoriesByParents && (
            <div className={`text-xs mb-2 px-2 py-1 rounded ${
              isDarkMode ? 'bg-orange-900 text-orange-300' : 'bg-orange-100 text-orange-700'
            }`}>
              🔍 Showing only parent dependencies in categories
            </div>
          )}
          {clickedVariable && (
            <div className="text-xs text-blue-600 mb-2 font-medium">
              📌 Pinned (click again to unpin)
            </div>
          )}
          <div className={`text-sm ${
            isDarkMode ? 'text-gray-300' : 'text-gray-600'
          }`}>
            {(() => {
              const activeVar = variableMap.get(searchedVariable || clickedVariable || hoveredVariable!);
              const directDeps = activeVar?.dependencies || [];
              const indirectDeps = Array.from(getHighlightedDependencies.indirect);
              const directChildrenList = Array.from(getHighlightedDependencies.children).filter(id => id !== activeVar?.id);
              const indirectChildrenList = Array.from(getHighlightedDependencies.indirectChildren);
              
              return (
                <>
                  {directDeps.length > 0 && (
                    <>
                      <p className="mb-1 font-medium">Direct Dependencies:</p>
                      <ul className="list-disc list-inside mb-3">
                        {directDeps.map(dep => (
                          <li key={dep} className="text-red-600 font-medium">{dep}</li>
                        ))}
                      </ul>
                    </>
                  )}
                  {indirectDeps.length > 0 && (
                    <>
                      <p className="mb-1 font-medium">Indirect Dependencies:</p>
                      <ul className="list-disc list-inside mb-3">
                        {indirectDeps.map(dep => (
                          <li key={dep} className="text-green-500 font-medium">{dep}</li>
                        ))}
                      </ul>
                    </>
                  )}
                  {directChildrenList.length > 0 && (
                    <>
                      <p className="mb-1 font-medium">Direct Children:</p>
                      <ul className="list-disc list-inside mb-3">
                        {directChildrenList.map(child => (
                          <li key={child} className="text-yellow-600 font-medium">{child}</li>
                        ))}
                      </ul>
                    </>
                  )}
                  {indirectChildrenList.length > 0 && (
                    <>
                      <p className="mb-1 font-medium">Indirect Children:</p>
                      <ul className="list-disc list-inside mb-3">
                        {indirectChildrenList.map(child => (
                          <li key={child} className="text-yellow-500 font-medium">{child}</li>
                        ))}
                      </ul>
                    </>
                  )}
                  {directDeps.length === 0 && (indirectDeps.length === 0 || !showIndirectDependencies) && (
                    <p className={`italic ${
                      isDarkMode ? 'text-gray-400' : 'text-gray-500'
                    }`}>No dependencies (Base variable)</p>
                  )}
                </>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
};