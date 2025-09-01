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
  
  return createVariablesAndConnections(variableMap, allVariables);
}

export function parseCSVData(csvData: string): { variables: Variable[], connections: Connection[] } {
  const lines = csvData.trim().split('\n');
  const variableMap = new Map<string, string[]>();
  const allVariables = new Set<string>();
  const variableTypes = new Map<string, string>();
  
  // Skip header row (assuming first row is header)
  const dataLines = lines.slice(1);
  
  dataLines.forEach(line => {
    // Split by comma but handle quoted fields
    const parts = parseCSVLine(line);
    
    if (parts.length >= 4) { // Ensure we have at least columns A, B, C, D
      const variableName = parts[0]?.trim();
      const variableType = parts[1]?.trim();
      // Skip column C (parts[2])
      const dependenciesStr = parts[3]?.trim();
      
      if (variableName) {
        allVariables.add(variableName);
        variableTypes.set(variableName, variableType || '');
        
        // Parse dependencies from column D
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
  
  return createVariablesAndConnectionsWithTypes(variableMap, allVariables, variableTypes);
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

function createVariablesAndConnectionsWithTypes(
  variableMap: Map<string, string[]>, 
  allVariables: Set<string>,
  variableTypes: Map<string, string>
): { variables: Variable[], connections: Connection[] } {
  const variables: Variable[] = [];
  const connections: Connection[] = [];
  const levels = new Map<string, number>();

  // Calculate levels based on dependency hierarchy
  function calculateLevel(varName: string, visited = new Set<string>()): number {
    if (levels.has(varName)) return levels.get(varName)!;
    if (visited.has(varName)) return 0; // Circular dependency - assign level 0
    
    visited.add(varName);
    const deps = variableMap.get(varName) || [];
    
    if (deps.length === 0) {
      // Rule 1: No dependencies = Level 1
      levels.set(varName, 1);
      visited.delete(varName);
      return 1;
    } else {
      // Rule 2: Variable should be at lower level than its dependencies
      const maxDepLevel = Math.max(...deps.map(dep => calculateLevel(dep, visited)));
      const level = maxDepLevel + 1;
      levels.set(varName, level);
      visited.delete(varName);
      return level;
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

  // Create variables with hierarchical positions
  Array.from(allVariables).forEach(varName => {
    const level = levels.get(varName)!;
    const varsAtLevel = levelGroups.get(level)!;
    const indexAtLevel = varsAtLevel.indexOf(varName);
    
    // Horizontal positioning within level
    const x = (indexAtLevel - (varsAtLevel.length - 1) / 2) * 300 + 400;
    // Vertical positioning by level (top to bottom)
    const y = level * 200 + 50;
    
    const variableType = variableTypes.get(varName) || 'Unknown';
    
    variables.push({
      id: varName,
      name: varName,
      dependencies: variableMap.get(varName) || [],
      x,
      y,
      level,
      type: variableType
    });

    // Create connections (from dependency to variable)
    (variableMap.get(varName) || []).forEach(dep => {
      connections.push({ 
        from: dep, 
        to: varName,
        type: 'dependency'
      });
    });
  });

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