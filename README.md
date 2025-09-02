# Dependency Tree Visualizer

A React-based web application that creates interactive, Miro-like visualizations of variable dependencies with intelligent categorization.

## New Features: Variable Categorization

### Overview
The parser now automatically categorizes variables without dependencies into three distinct categories:
- **Inputs** (Blue) - External input variables
- **Constants** (Violet) - Configuration and constant values  
- **Database** (Cyan) - Database-related variables

### How It Works

1. **Automatic Categorization**: Variables with no dependencies are automatically distributed across the three categories
2. **Grid Layout**: Each category displays variables in a 6-column grid layout for optimal space utilization
3. **Visual Separation**: Category sections are clearly marked with headers and background boxes
4. **Connection Preservation**: All dependency relationships are maintained, including connections from category variables to tree variables

### Data Format Support

#### CSV Format (Recommended for Categorization)
```csv
Variable,Type,Dependencies
input1,Input,
input2,Input,
const1,Constant,
db1,Database,
var1,Variable,"input1; const1"
var2,Variable,"var1; db1"
```

#### Text Format
```
input1	
input2	
const1	
db1	
var1	input1; const1
var2	var1; db1
```

#### JSON Format
```json
{
  "input1": [],
  "input2": [],
  "const1": [],
  "db1": [],
  "var1": ["input1", "const1"],
  "var2": ["var1", "db1"]
}
```

### Visual Layout

- **Category Section**: Positioned at the top (y=50-200) with distinct background boxes
- **Tree Section**: Positioned below categories (y=300+) maintaining hierarchical dependency structure
- **Responsive Design**: Categories automatically adjust spacing based on variable count
- **Color Coding**: Each category has its own color scheme for easy identification

### Benefits

1. **Clear Organization**: Variables are logically grouped by their role in the system
2. **Better Understanding**: Developers can quickly identify input sources, constants, and data sources
3. **Maintained Relationships**: All dependency connections are preserved and visualized
4. **Scalable Layout**: Handles large numbers of variables efficiently with grid-based organization

## Usage

1. Upload a CSV, TXT, or JSON file with your variable dependencies
2. Variables without dependencies will automatically be categorized
3. Variables with dependencies will be displayed in the tree structure below
4. Use the search functionality to find specific variables
5. Hover over variables to see their relationships
6. Click variables to pin them and explore their dependency tree

## Technical Implementation

- **Parser Optimization**: Enhanced data parsing with intelligent categorization logic
- **Layout Engine**: Dynamic positioning system that separates categories from tree variables
- **Performance**: Viewport culling and memoized calculations for large datasets
- **Accessibility**: Keyboard navigation and screen reader support

## Browser Support

- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

## Development

```bash
npm install
npm run dev
npm run build
npm run lint
```
