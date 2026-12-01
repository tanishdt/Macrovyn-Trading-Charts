export interface DrawingToolItem {
  id: string;
  name: string;
  icon: string;
  kind: string | null;
}

export interface DrawingCategory {
  id: string;
  name: string;
  defaultIcon: string;
  tools: DrawingToolItem[];
}

export const DRAWING_CATEGORIES: DrawingCategory[] = [
  {
    id: 'cursor',
    name: 'Cursor',
    defaultIcon: 'Crosshair',
    tools: [
      { id: 'cursor-cross', name: 'Cross', icon: 'Crosshair', kind: null },
      { id: 'cursor-dot', name: 'Dot', icon: 'CircleDot', kind: null },
      { id: 'cursor-arrow', name: 'Arrow', icon: 'MousePointer', kind: null },
      { id: 'cursor-eraser', name: 'Eraser', icon: 'Eraser', kind: null }
    ]
  },
  {
    id: 'lines',
    name: 'Lines & Channels',
    defaultIcon: 'TrendingUp',
    tools: [
      { id: 'trend-line', name: 'Trend Line', icon: 'TrendingUp', kind: 'trend-line' },
      { id: 'ray', name: 'Ray', icon: 'ArrowUpRight', kind: 'ray' },
      { id: 'info-line', name: 'Info Line', icon: 'Info', kind: 'info-line' },
      { id: 'extended-line', name: 'Extended Line', icon: 'Maximize2', kind: 'extended-line' },
      { id: 'trend-angle', name: 'Trend Angle', icon: 'Compass', kind: 'trend-angle' },
      { id: 'horizontal-line', name: 'Horizontal Line', icon: 'Minus', kind: 'horizontal-line' },
      { id: 'horizontal-ray', name: 'Horizontal Ray', icon: 'ArrowRight', kind: 'horizontal-ray' },
      { id: 'vertical-line', name: 'Vertical Line', icon: 'SeparatorVertical', kind: 'vertical-line' },
      { id: 'cross-line', name: 'Cross Line', icon: 'Plus', kind: 'cross-line' },
      { id: 'parallel-channel', name: 'Parallel Channel', icon: 'Columns', kind: 'parallel-channel' },
      { id: 'disjoint-channel', name: 'Disjoint Channel', icon: 'Split', kind: 'disjoint-channel' },
      { id: 'flat-top-bottom', name: 'Flat Top / Bottom', icon: 'SquareCode', kind: 'flat-top-bottom' }
    ]
  },
  {
    id: 'fibonacci',
    name: 'Fibonacci',
    defaultIcon: 'SlidersHorizontal',
    tools: [
      { id: 'fib-retracement', name: 'Fib Retracement', icon: 'SlidersHorizontal', kind: 'fib-retracement' },
      { id: 'trend-based-fib-extension', name: 'Trend-Based Fib Extension', icon: 'TrendingUp', kind: 'trend-based-fib-extension' },
      { id: 'fib-channel', name: 'Fib Channel', icon: 'AlignJustify', kind: 'fib-channel' },
      { id: 'fib-time-zone', name: 'Fib Time Zones', icon: 'Clock', kind: 'fib-time-zone' },
      { id: 'fib-speed-resistance-fan', name: 'Fib Speed Resistance Fan', icon: 'Fan', kind: 'fib-speed-resistance-fan' },
      { id: 'fib-circles', name: 'Fib Circles', icon: 'Disc', kind: 'fib-circles' },
      { id: 'fib-spiral', name: 'Fib Spiral', icon: 'RotateCw', kind: 'fib-spiral' }
    ]
  },
  {
    id: 'gann',
    name: 'Gann & Pitchforks',
    defaultIcon: 'GitFork',
    tools: [
      { id: 'pitchfork', name: 'Pitchfork', icon: 'GitFork', kind: 'pitchfork' },
      { id: 'schiff-pitchfork', name: 'Schiff Pitchfork', icon: 'GitFork', kind: 'schiff-pitchfork' },
      { id: 'modified-schiff-pitchfork', name: 'Modified Schiff Pitchfork', icon: 'GitFork', kind: 'modified-schiff-pitchfork' },
      { id: 'inside-pitchfork', name: 'Inside Pitchfork', icon: 'GitFork', kind: 'inside-pitchfork' },
      { id: 'gann-fan', name: 'Gann Fan', icon: 'Fan', kind: 'gann-fan' },
      { id: 'gann-box', name: 'Gann Box', icon: 'Box', kind: 'gann-box' },
      { id: 'gann-square', name: 'Gann Square', icon: 'Square', kind: 'gann-square' }
    ]
  },
  {
    id: 'patterns',
    name: 'Harmonic & Waves',
    defaultIcon: 'Shapes',
    tools: [
      { id: 'xabcd-pattern', name: 'XABCD Pattern', icon: 'Activity', kind: 'xabcd-pattern' },
      { id: 'cypher-pattern', name: 'Cypher Pattern', icon: 'Activity', kind: 'cypher-pattern' },
      { id: 'head-and-shoulders', name: 'Head and Shoulders', icon: 'UserCheck', kind: 'head-and-shoulders' },
      { id: 'abcd-pattern', name: 'ABCD Pattern', icon: 'Activity', kind: 'abcd-pattern' },
      { id: 'triangle-pattern', name: 'Triangle Pattern', icon: 'Triangle', kind: 'triangle-pattern' },
      { id: 'three-drives-pattern', name: 'Three Drives Pattern', icon: 'Activity', kind: 'three-drives-pattern' },
      { id: 'elliott-impulse', name: 'Elliott Impulse Wave (12345)', icon: 'BarChart2', kind: 'elliott-impulse' },
      { id: 'elliott-correction', name: 'Elliott Correction Wave (ABC)', icon: 'BarChart2', kind: 'elliott-correction' },
      { id: 'elliott-triangle', name: 'Elliott Triangle Wave (ABCDE)', icon: 'Triangle', kind: 'elliott-triangle' },
      { id: 'elliott-double-combo', name: 'Elliott Double Combo (WXY)', icon: 'BarChart2', kind: 'elliott-double-combo' },
      { id: 'elliott-triple-combo', name: 'Elliott Triple Combo (WXYXZ)', icon: 'BarChart2', kind: 'elliott-triple-combo' }
    ]
  },
  {
    id: 'projection',
    name: 'Prediction & Measurement',
    defaultIcon: 'Target',
    tools: [
      { id: 'long-position', name: 'Long Position', icon: 'ArrowUpCircle', kind: 'long-position' },
      { id: 'short-position', name: 'Short Position', icon: 'ArrowDownCircle', kind: 'short-position' },
      { id: 'position-forecast', name: 'Forecast', icon: 'Target', kind: 'position-forecast' },
      { id: 'date-range', name: 'Date Range', icon: 'Calendar', kind: 'date-range' },
      { id: 'price-range', name: 'Price Range', icon: 'DollarSign', kind: 'price-range' },
      { id: 'date-and-price-range', name: 'Date and Price Range', icon: 'Maximize', kind: 'date-and-price-range' },
      { id: 'bar-pattern', name: 'Bars Pattern', icon: 'BarChart', kind: 'bar-pattern' },
      { id: 'ghost-feed', name: 'Ghost Feed', icon: 'Sparkles', kind: 'ghost-feed' }
    ]
  },
  {
    id: 'shapes',
    name: 'Shapes & Brushes',
    defaultIcon: 'PenTool',
    tools: [
      { id: 'brush', name: 'Brush', icon: 'Brush', kind: 'brush' },
      { id: 'highlighter', name: 'Highlighter', icon: 'Highlighter', kind: 'highlighter' },
      { id: 'rectangle', name: 'Rectangle', icon: 'Square', kind: 'rectangle' },
      { id: 'rotated-rectangle', name: 'Rotated Rectangle', icon: 'RotateCw', kind: 'rotated-rectangle' },
      { id: 'circle', name: 'Circle', icon: 'Circle', kind: 'circle' },
      { id: 'ellipse', name: 'Ellipse', icon: 'Disc', kind: 'ellipse' },
      { id: 'triangle', name: 'Triangle', icon: 'Triangle', kind: 'triangle' },
      { id: 'arc', name: 'Arc', icon: 'Moon', kind: 'arc' },
      { id: 'polyline', name: 'Polyline', icon: 'Spline', kind: 'polyline' },
      { id: 'path', name: 'Path', icon: 'Route', kind: 'path' }
    ]
  },
  {
    id: 'annotation',
    name: 'Text & Notes',
    defaultIcon: 'Type',
    tools: [
      { id: 'text', name: 'Text', icon: 'Type', kind: 'text' },
      { id: 'anchored-text', name: 'Anchored Text', icon: 'Anchor', kind: 'text' },
      { id: 'note', name: 'Note', icon: 'FileText', kind: 'note' },
      { id: 'callout', name: 'Callout', icon: 'MessageSquare', kind: 'callout' },
      { id: 'price-label', name: 'Price Label', icon: 'Tag', kind: 'price-label' },
      { id: 'price-note', name: 'Price Note', icon: 'FileQuestion', kind: 'price-note' },
      { id: 'arrow-marker', name: 'Arrow Marker', icon: 'ArrowRightCircle', kind: 'arrow-marker' },
      { id: 'flag-mark', name: 'Flag Mark', icon: 'Flag', kind: 'flag-mark' }
    ]
  }
];
