import { Variable, Connection } from '../types';

export function parseJSONData(jsonData: any): { variables: Variable[], connections: Connection[] } {
  const variableMap = new Map<string, string[]>();
  const allVariables = new Set<string>();
  
  // Handle different JSON structures
  let data = jsonData;
  if (Array.isArray(jsonData)) {
    // Array of objects: [{"variable": "var1", "dependencies": ["dep1", "dep2"]}, ...]
    data.forEach((item: any) => {
      const variable = item.variable || item.name || item.var;
      const dependencies = item.dependencies || item.deps || item.depends_on || [];
      
      if (variable) {
        allVariables.add(variable);
        variableMap.set(variable, Array.isArray(dependencies) ? dependencies : []);
        dependencies.forEach((dep: string) => allVariables.add(dep));
      }
    });
  } else if (typeof jsonData === 'object') {
    // Object format: {"var1": ["dep1", "dep2"], "var2": ["dep3"], ...}
    Object.entries(data).forEach(([variable, dependencies]: [string, any]) => {
      allVariables.add(variable);
      const deps = Array.isArray(dependencies) ? dependencies : 
                   typeof dependencies === 'string' ? dependencies.split(';').map(d => d.trim()) : [];
      variableMap.set(variable, deps);
      deps.forEach((dep: string) => allVariables.add(dep));
    });
  }
  
  // Create a dummy variableTypes map for consistency
  const variableTypes = new Map<string, string>();
  Array.from(allVariables).forEach(varName => {
    variableTypes.set(varName, 'Unknown');
  });
  
  return createVariablesAndConnectionsWithCategories(variableMap, allVariables, variableTypes);
}

export function parseCSVData(csvData: string): { variables: Variable[], connections: Connection[] } {
  const lines = csvData.trim().split('\n');
  const variableMap = new Map<string, string[]>();
  const allVariables = new Set<string>();
  const variableTypes = new Map<string, string>();
  
  // Skip header row (assuming first row is header)
  const dataLines = lines.slice(1);
  
  // Expected CSV structure (3 columns):
  // Column A: Variable Name
  // Column B: Variable Type  
  // Column C: Dependencies (semicolon-separated)
  
  dataLines.forEach(line => {
    // Split by comma but handle quoted fields
    const parts = parseCSVLine(line);
    
    if (parts.length >= 3) { // Ensure we have at least columns A, B, C
      const variableName = parts[0]?.trim();
      const variableType = parts[1]?.trim();
      const dependenciesStr = parts[2]?.trim(); // Column C contains dependencies
      
      if (variableName) {
        allVariables.add(variableName);
        variableTypes.set(variableName, variableType || '');
        
        // Parse dependencies from column C
        const dependencies: string[] = [];
        if (dependenciesStr && dependenciesStr.length > 0) {
          // Split by semicolon and clean up
          dependencies.push(...dependenciesStr
            .split(';')
            .map(dep => dep.trim())
            .filter(dep => dep.length > 0)
          );
        }
        
        variableMap.set(variableName, dependencies);
        
        // Add dependency variables to allVariables set
        dependencies.forEach(dep => {
          allVariables.add(dep);
          // If dependency doesn't have a type yet, we'll handle it later
          if (!variableTypes.has(dep)) {
            variableTypes.set(dep, 'Dependency'); // Default type for dependencies not explicitly defined
          }
        });
      }
    }
  });
  
  return createVariablesAndConnectionsWithCategories(variableMap, allVariables, variableTypes);
}

// Helper function to parse CSV line handling quoted fields
function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  
  result.push(current); // Add the last field
  return result;
}

function createVariablesAndConnectionsWithCategories(
  variableMap: Map<string, string[]>, 
  allVariables: Set<string>,
  variableTypes: Map<string, string>
): { variables: Variable[], connections: Connection[] } {
  const variables: Variable[] = [];
  const connections: Connection[] = [];
  const levels = new Map<string, number>();

  // Separate variables into categories and tree variables
  const categoryVariables: Variable[] = [];
  const treeVariables: Variable[] = [];
  
  // Categorize variables without dependencies
  const variablesWithoutDeps = Array.from(allVariables).filter(varName => {
    const deps = variableMap.get(varName) || [];
    return deps.length === 0;
  });
  
  // Create a map to store category assignments based on Type column
  const categoryAssignments = new Map<string, 'inputs' | 'constants' | 'database'>();
  
  // Assign categories based on Type column (Column B) - exact matches only
  variablesWithoutDeps.forEach(varName => {
    const variableType = variableTypes.get(varName) || '';
    const trimmedType = variableType.trim().toLowerCase();
    
    // Only assign to categories for exact matches (case-insensitive)
    if (trimmedType === 'input') {
      categoryAssignments.set(varName, 'inputs');
    } else if (trimmedType === 'constant') {
      categoryAssignments.set(varName, 'constants');
    } else if (trimmedType === 'database') {
      categoryAssignments.set(varName, 'database');
    } else {
      // For any other type (empty, unknown, typos), do NOT assign to categories
      // These will be handled as tree variables
      // Don't add to categoryAssignments - it will be handled as tree variable
    }
  });
  
  // Group variables by their assigned categories
  const categoryGroups = new Map<'inputs' | 'constants' | 'database', string[]>();
  categoryGroups.set('inputs', []);
  categoryGroups.set('constants', []);
  categoryGroups.set('database', []);
  
  variablesWithoutDeps.forEach(varName => {
    const category = categoryAssignments.get(varName);
    if (category) {
      // Variable was assigned to a category
      categoryGroups.get(category)!.push(varName);
    } else {
      // Variable was not assigned to any category (empty type, unknown type, typos)
      // Add it to tree variables as a base variable
      treeVariables.push({
        id: varName,
        name: varName,
        dependencies: [],
        x: 400, // Default position
        y: 500, // Below categories
        level: 1, // Base level
        type: variableTypes.get(varName) || 'Unknown',
        category: 'tree'
      });
    }
  });
  
  // Calculate the maximum height needed for categories
  let maxCategoryHeight = 0;
  
  categoryGroups.forEach((categoryVars, categoryName) => {
    if (categoryVars.length === 0) return;
    
    // Calculate rows needed for this category
    const rowsNeeded = Math.ceil(categoryVars.length / 6);
    const categoryHeight = rowsNeeded * 80 + 100; // 80px per row + 100px for header
    maxCategoryHeight = Math.max(maxCategoryHeight, categoryHeight);
    
    categoryVars.forEach((varName, index) => {
      const variableType = variableTypes.get(varName) || 'Unknown';
      
      // Position variables in a grid layout within each category
      const row = Math.floor(index / 6); // 6 variables per row
      const col = index % 6;
      
      // Calculate x position based on category index
      const categoryIndex = categoryName === 'inputs' ? 0 : categoryName === 'constants' ? 1 : 2;
      
      categoryVariables.push({
        id: varName,
        name: varName,
        dependencies: [],
        x: (categoryIndex * 1000) + (col * 150) + 200, // 1000px spacing between categories, 150px between variables
        y: (row * 100) + 150, // 100px spacing between rows, starting at y=150 (below headers)
        level: 0, // Level 0 for category variables
        type: variableType,
        category: categoryName
      });
    });
  });

  // Calculate levels for variables with dependencies (tree variables)
  function calculateLevel(varName: string, visited = new Set<string>()): number {
    if (levels.has(varName)) return levels.get(varName)!;
    if (visited.has(varName)) return 0; // Circular dependency - assign level 0
    
    visited.add(varName);
    const deps = variableMap.get(varName) || [];
    
    if (deps.length === 0) {
      // Variables without dependencies are already handled in categories
      return 0;
    } else {
      // Rule: Variable should be at lower level than its dependencies
      const maxDepLevel = Math.max(...deps.map(dep => calculateLevel(dep, visited)));
      const level = maxDepLevel + 1;
      levels.set(varName, level);
      visited.delete(varName);
      return level;
    }
  }

  // Calculate levels for all variables with dependencies
  Array.from(allVariables).forEach(varName => {
    const deps = variableMap.get(varName) || [];
    if (deps.length > 0) {
      calculateLevel(varName);
    }
  });

  // Group tree variables by level for positioning
  const levelGroups = new Map<number, string[]>();
  Array.from(allVariables).forEach(varName => {
    const deps = variableMap.get(varName) || [];
    if (deps.length > 0) { // Only process variables with dependencies
      const level = levels.get(varName) || 1;
      if (!levelGroups.has(level)) {
        levelGroups.set(level, []);
      }
      levelGroups.get(level)!.push(varName);
    }
  });

  // Create tree variables with hierarchical positions
  Array.from(allVariables).forEach(varName => {
    const deps = variableMap.get(varName) || [];
    if (deps.length > 0) { // Only process variables with dependencies
      const level = levels.get(varName) || 1;
      const varsAtLevel = levelGroups.get(level) || [];
      const indexAtLevel = varsAtLevel.indexOf(varName);
      
      // Horizontal positioning within level
      const x = (indexAtLevel - (varsAtLevel.length - 1) / 2) * 300 + 400;
      // Vertical positioning by level (below categories with proper spacing)
      const treeStartY = maxCategoryHeight + 200; // 200px buffer after categories
      const y = treeStartY + (level * 200);
      
      const variableType = variableTypes.get(varName) || 'Unknown';
      
      treeVariables.push({
        id: varName,
        name: varName,
        dependencies: deps,
        x,
        y,
        level,
        type: variableType,
        category: 'tree'
      });

      // Create connections (from dependency to variable)
      deps.forEach(dep => {
        connections.push({ 
          from: dep, 
          to: varName,
          type: 'dependency'
        });
      });
    }
  });

  // Combine category and tree variables
  variables.push(...categoryVariables, ...treeVariables);

  return { variables, connections };
}

function createVariablesAndConnections(variableMap: Map<string, string[]>, allVariables: Set<string>): { variables: Variable[], connections: Connection[] } {
  const variables: Variable[] = [];
  const connections: Connection[] = [];
  const levels = new Map<string, number>();

  // Calculate levels for hierarchical layout
  function calculateLevel(varName: string, visited = new Set<string>()): number {
    if (levels.has(varName)) return levels.get(varName)!;
    if (visited.has(varName)) return 0; // Circular dependency
    
    visited.add(varName);
    const deps = variableMap.get(varName) || [];
    
    if (deps.length > 0) {
      const maxDepLevel = Math.max(...deps.map(dep => calculateLevel(dep, visited)));
      const level = maxDepLevel + 1;
      levels.set(varName, level);
      visited.delete(varName);
      return level;
    } else {
      levels.set(varName, 0);
      visited.delete(varName);
      return 0;
    }
  }

  // Calculate levels for all variables
  Array.from(allVariables).forEach(varName => {
    calculateLevel(varName);
  });

  // Group variables by level for positioning
  const levelGroups = new Map<number, string[]>();
  Array.from(allVariables).forEach(varName => {
    const level = levels.get(varName)!;
    if (!levelGroups.has(level)) {
      levelGroups.set(level, []);
    }
    levelGroups.get(level)!.push(varName);
  });

  // Create variables with hierarchical positions (vertical layout)
  Array.from(allVariables).forEach(varName => {
    const level = levels.get(varName)!;
    const varsAtLevel = levelGroups.get(level)!;
    const indexAtLevel = varsAtLevel.indexOf(varName);
    
    // Horizontal positioning within level
    const x = (indexAtLevel - (varsAtLevel.length - 1) / 2) * 300 + 400;
    // Vertical positioning by level (top to bottom)
    const y = level * 200 + 150;
    
    variables.push({
      id: varName,
      name: varName,
      dependencies: variableMap.get(varName) || [],
      x,
      y,
      level: level + 1 // Display level (1-based)
    });

    // Create connections
    (variableMap.get(varName) || []).forEach(dep => {
      connections.push({ from: dep, to: varName });
    });
  });

  return { variables, connections };
}

export function parseVariableData(rawData: string): { variables: Variable[], connections: Connection[] } {
  const lines = rawData.trim().split('\n');
  const variableMap = new Map<string, string[]>();
  const allVariables = new Set<string>();
  
  // Parse the data format and collect all variables
  lines.forEach(line => {
    const parts = line.split('\t');
    if (parts.length >= 2) {
      const variable = parts[0].trim();
      const dependencies = parts[1].split(';').map(dep => dep.trim()).filter(dep => dep.length > 0);
      
      // Add the main variable
      allVariables.add(variable);
      variableMap.set(variable, dependencies);
      
      // Add all dependency variables
      dependencies.forEach(dep => allVariables.add(dep));
    }
  });

  return createVariablesAndConnections(variableMap, allVariables);
}