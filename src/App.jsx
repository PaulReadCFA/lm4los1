import { useState, useMemo } from "react";
import {
  ComposedChart,
  Bar,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Label
} from "recharts";

function Card({ title, children, className = "" }) {
  return (
    <div className={`bg-white rounded-lg shadow-md p-5 border border-gray-200 ${className}`}>
      <h2 className="font-serif text-xl text-slate-800 mb-4">{title}</h2>
      <div className="font-sans text-sm text-gray-700">{children}</div>
    </div>
  );
}

function calculateStatistics(data) {
  // Filter out rows where probability is 0
  const validData = data.filter(d => d.probability > 0);
  
  if (validData.length === 0) {
    return { expectedValue: 0, variance: 0, stdDev: 0, totalProb: 0, isValid: false };
  }
  
  const totalProb = validData.reduce((sum, d) => sum + d.probability, 0);
  
  // Calculate expected value: E(X) = Σ P(Xi) × Xi
  const expectedValue = validData.reduce((sum, d) => {
    return sum + (d.probability / 100) * d.randomVariable;
  }, 0);
  
  // Calculate variance: σ² = Σ P(Xi) × (Xi - E(X))²
  const variance = validData.reduce((sum, d) => {
    const deviation = d.randomVariable - expectedValue;
    return sum + (d.probability / 100) * Math.pow(deviation, 2);
  }, 0);
  
  const stdDev = Math.sqrt(variance);
  
  return {
    expectedValue,
    variance,
    stdDev,
    totalProb,
    isValid: Math.abs(totalProb - 100) < 0.01,
    validData
  };
}

export default function ExpectedValueCalculator() {
  // Default probabilities (user sets these)
  const defaultProbabilities = [
    { id: 1, probability: 5.0 },
    { id: 2, probability: 10.0 },
    { id: 3, probability: 6.0 },
    { id: 4, probability: 11.0 },
    { id: 5, probability: 13.0 },
    { id: 6, probability: 4.0 },
    { id: 7, probability: 2.0 },
    { id: 8, probability: 15.0 },
    { id: 9, probability: 13.0 },
    { id: 10, probability: 21.0 },
  ];
  
  const [probabilities, setProbabilities] = useState(defaultProbabilities);
  const [randomMultiplier, setRandomMultiplier] = useState(10);
  const [showCalculations, setShowCalculations] = useState(false);
  const [showDataTable, setShowDataTable] = useState(false);
  
  // Generate initial random variables
  const generateRandomVariables = () => {
    return probabilities.map(p => ({
      ...p,
      randomVariable: parseFloat((Math.random() * randomMultiplier).toFixed(2))
    }));
  };
  
  const [data, setData] = useState(generateRandomVariables());
  
  const stats = useMemo(() => calculateStatistics(data), [data]);
  
  // Recalculate = generate NEW random variables, keep probabilities
  const recalculate = () => {
    const newData = probabilities.map(p => ({
      ...p,
      randomVariable: parseFloat((Math.random() * randomMultiplier).toFixed(2))
    }));
    setData(newData);
  };
  
  // Update probabilities (user input)
  const handleProbabilityChange = (id, value) => {
    const newProb = parseFloat(value) || 0;
    setProbabilities(prev => prev.map(p => 
      p.id === id ? { ...p, probability: newProb } : p
    ));
    // Also update data
    setData(prev => prev.map(d =>
      d.id === id ? { ...d, probability: newProb } : d
    ));
  };
  
  const addRow = () => {
    if (probabilities.length < 15) {
      const newId = Math.max(...probabilities.map(d => d.id)) + 1;
      const newProb = { id: newId, probability: 0 };
      setProbabilities([...probabilities, newProb]);
      setData([...data, { ...newProb, randomVariable: parseFloat((Math.random() * randomMultiplier).toFixed(2)) }]);
    }
  };
  
  const removeRow = (id) => {
    if (probabilities.length > 1) {
      setProbabilities(probabilities.filter(p => p.id !== id));
      setData(data.filter(d => d.id !== id));
    }
  };
  
  // Prepare chart data
  const chartData = useMemo(() => {
    return data.map((d, index) => ({
      index: index + 1,
      randomVariable: d.randomVariable,
      probability: d.probability,
      expectedValue: stats.expectedValue,
      stdDev: stats.stdDev
    }));
  }, [data, stats]);
  
  // Custom dot for probability scatter
  const CustomProbabilityDot = (props) => {
    const { cx, cy, value } = props;
    if (!value || value === 0) return null;
    
    return (
      <g>
        <circle cx={cx} cy={cy} r={6} fill="#f97316" stroke="#fff" strokeWidth={2} />
        <text 
          x={cx + 15} 
          y={cy + 4} 
          fill="#f97316" 
          fontSize="11" 
          fontWeight="600"
        >
          {value.toFixed(1)}%
        </text>
      </g>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <main className="max-w-7xl mx-auto px-4">
        
        {/* Recalculate Section */}
        <Card title="Random Variable Generator" className="mb-6">
          <div className="mb-4 text-sm text-gray-600">
            Set your probability distribution below, then click <strong>Recalculate</strong> to generate 
            new random variables. The probabilities stay fixed while random variables change on each recalculation.
          </div>
          
          <div className="flex items-end gap-4 mb-4">
            <label className="flex flex-col">
              <span className="text-sm font-medium text-gray-700 mb-1">
                Random Variable Multiplier
                <span className="text-gray-500 font-normal ml-1">(like RAND() × ?)</span>
              </span>
              <input
                type="number"
                step="1"
                min="1"
                max="1000"
                value={randomMultiplier}
                onChange={(e) => setRandomMultiplier(parseFloat(e.target.value) || 10)}
                className="w-32 rounded border border-gray-300 px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                aria-label="Multiplier for random variable generation"
              />
            </label>
            
            <button
              onClick={recalculate}
              className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded shadow-sm focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:outline-none"
            >
              🎲 Recalculate Random Variables
            </button>
          </div>
          
          <div className="p-3 bg-blue-50 rounded border border-blue-200 text-sm">
            <strong>How it works:</strong> Each time you click Recalculate, new random variables are generated 
            (similar to Excel's RAND() × {randomMultiplier}). The probabilities you set remain constant, 
            allowing you to see how different random values with the same probability distribution 
            produce different expected values and standard deviations.
          </div>
        </Card>
        
        {/* Probability Distribution Input */}
        <Card title="Probability Distribution - Set Your Probabilities" className="mb-6">
          
          <div className="mb-4 text-sm text-gray-600">
            Enter the probability for each outcome. Probabilities should sum to 100%. 
            Random variables will be generated when you click Recalculate.
          </div>
          
          {/* Validation Messages */}
          {!stats.isValid && stats.totalProb > 0 && (
            <div className="mb-4 p-3 bg-yellow-50 border border-yellow-300 rounded" role="alert">
              <strong className="text-yellow-800">Note:</strong>
              <span className="text-yellow-700 ml-2">
                Probabilities sum to {stats.totalProb.toFixed(2)}%. They should sum to 100%.
              </span>
            </div>
          )}
          
          <div className="overflow-x-auto">
            <table className="w-full border-collapse border border-gray-300">
              <caption className="sr-only">
                Probability distribution with user-set probabilities and randomly generated variables
              </caption>
              <thead>
                <tr className="bg-gray-100">
                  <th scope="col" className="border border-gray-300 px-3 py-2 text-center font-semibold w-20">
                    #
                  </th>
                  <th scope="col" className="border border-gray-300 px-3 py-2 text-center font-semibold">
                    Probability (%)
                    <div className="text-xs font-normal text-gray-500">(User sets - stays fixed)</div>
                  </th>
                  <th scope="col" className="border border-gray-300 px-3 py-2 text-center font-semibold">
                    Random Variable
                    <div className="text-xs font-normal text-gray-500">(Generated on recalculate)</div>
                  </th>
                  <th scope="col" className="border border-gray-300 px-3 py-2 text-center font-semibold w-24">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.map((row, index) => (
                  <tr key={row.id} className="hover:bg-gray-50">
                    <th scope="row" className="border border-gray-300 px-3 py-2 text-center font-medium bg-gray-50">
                      {index + 1}
                    </th>
                    <td className="border border-gray-300 px-2 py-2">
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        max="100"
                        value={row.probability}
                        onChange={(e) => handleProbabilityChange(row.id, e.target.value)}
                        className="w-full rounded border border-gray-300 px-3 py-1 text-center focus:ring-2 focus:ring-blue-500 focus:border-blue-500 focus:outline-none"
                        aria-label={`Probability for outcome ${index + 1}`}
                      />
                    </td>
                    <td className="border border-gray-300 px-2 py-2">
                      <input
                        type="number"
                        step="0.01"
                        value={row.randomVariable}
                        readOnly
                        className="w-full rounded border border-gray-200 bg-gray-50 px-3 py-1 text-center text-gray-600 cursor-not-allowed"
                        aria-label={`Random variable for outcome ${index + 1} (read-only)`}
                      />
                    </td>
                    <td className="border border-gray-300 px-2 py-2 text-center">
                      <button
                        onClick={() => removeRow(row.id)}
                        disabled={data.length <= 1}
                        className="px-2 py-1 text-xs bg-red-100 hover:bg-red-200 text-red-700 rounded disabled:opacity-50 disabled:cursor-not-allowed focus:ring-2 focus:ring-red-500 focus:outline-none"
                        aria-label={`Remove outcome ${index + 1}`}
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
                <tr className="bg-gray-100 font-semibold">
                  <td className="border border-gray-300 px-3 py-2 text-right" colSpan="1">
                    Total:
                  </td>
                  <td className="border border-gray-300 px-3 py-2 text-center">
                    <span className={stats.isValid ? "text-green-600" : "text-red-600"}>
                      {stats.totalProb.toFixed(2)}%
                    </span>
                  </td>
                  <td className="border border-gray-300 px-3 py-2" colSpan="2"></td>
                </tr>
              </tbody>
            </table>
          </div>
          
          <div className="mt-4">
            <button
              onClick={addRow}
              disabled={data.length >= 15}
              className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded disabled:opacity-50 disabled:cursor-not-allowed focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 focus:outline-none"
            >
              Add Outcome
            </button>
            <span className="ml-3 text-xs text-gray-500">
              ({data.length} of 15 maximum outcomes)
            </span>
          </div>
        </Card>
        
        {/* Results Section */}
        {stats.isValid && (
          <Card title="Calculated Results" className="mb-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              
              <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                <div className="text-sm text-gray-600 mb-1">Expected Value E(X)</div>
                <div className="text-3xl font-bold text-blue-700">{stats.expectedValue.toFixed(2)}</div>
                <div className="text-xs text-gray-500 mt-1">SUMPRODUCT(P, X)</div>
              </div>
              
              <div className="p-4 bg-purple-50 rounded-lg border border-purple-200">
                <div className="text-sm text-gray-600 mb-1">Variance σ²(X)</div>
                <div className="text-3xl font-bold text-purple-700">{stats.variance.toFixed(4)}</div>
                <div className="text-xs text-gray-500 mt-1">SUMPRODUCT(P, (X-E(X))²)</div>
              </div>
              
              <div className="p-4 bg-cyan-50 rounded-lg border border-cyan-200">
                <div className="text-sm text-gray-600 mb-1">Standard Deviation σ(X)</div>
                <div className="text-3xl font-bold text-cyan-700">{stats.stdDev.toFixed(2)}</div>
                <div className="text-xs text-gray-500 mt-1">√Variance</div>
              </div>
            </div>
            
            <div className="mt-4 flex gap-3">
              <button
                onClick={() => setShowCalculations(!showCalculations)}
                className="px-4 py-2 text-sm bg-gray-100 hover:bg-gray-200 rounded border border-gray-300 focus:ring-2 focus:ring-gray-500 focus:outline-none"
                aria-expanded={showCalculations}
              >
                {showCalculations ? 'Hide' : 'Show'} Step-by-Step Calculations
              </button>
              
              <button
                onClick={() => setShowDataTable(!showDataTable)}
                className="px-4 py-2 text-sm bg-gray-100 hover:bg-gray-200 rounded border border-gray-300 focus:ring-2 focus:ring-gray-500 focus:outline-none"
                aria-expanded={showDataTable}
              >
                {showDataTable ? 'Hide' : 'Show'} Data Table
              </button>
            </div>
            
            {/* Step-by-step calculations */}
            {showCalculations && (
              <div className="mt-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
                <h3 className="font-semibold text-base mb-3">Step-by-Step Calculations</h3>
                
                <div className="space-y-4 text-sm">
                  <div>
                    <h4 className="font-semibold text-gray-700 mb-2">1. Expected Value E(X) = SUMPRODUCT(Probability, Random Variable):</h4>
                    <div className="ml-4 space-y-1 font-mono text-xs">
                      {stats.validData.map((d, i) => (
                        <div key={i}>
                          ({d.probability.toFixed(2)}% × {d.randomVariable.toFixed(2)}) = {((d.probability / 100) * d.randomVariable).toFixed(4)}
                        </div>
                      ))}
                      <div className="border-t border-gray-300 pt-1 mt-1 font-bold">
                        E(X) = {stats.expectedValue.toFixed(4)}
                      </div>
                    </div>
                  </div>
                  
                  <div>
                    <h4 className="font-semibold text-gray-700 mb-2">2. Variance σ²(X) = SUMPRODUCT(Probability, (Random Variable - E(X))²):</h4>
                    <div className="ml-4 space-y-1 font-mono text-xs">
                      {stats.validData.map((d, i) => {
                        const deviation = d.randomVariable - stats.expectedValue;
                        const contribution = (d.probability / 100) * Math.pow(deviation, 2);
                        return (
                          <div key={i}>
                            {d.probability.toFixed(2)}% × ({d.randomVariable.toFixed(2)} - {stats.expectedValue.toFixed(2)})² = {contribution.toFixed(6)}
                          </div>
                        );
                      })}
                      <div className="border-t border-gray-300 pt-1 mt-1 font-bold">
                        σ²(X) = {stats.variance.toFixed(6)}
                      </div>
                    </div>
                  </div>
                  
                  <div>
                    <h4 className="font-semibold text-gray-700 mb-2">3. Standard Deviation σ(X) = SQRT(Variance):</h4>
                    <div className="ml-4 font-mono text-xs">
                      σ(X) = √{stats.variance.toFixed(6)} = {stats.stdDev.toFixed(4)}
                    </div>
                  </div>
                </div>
              </div>
            )}
            
            {/* Data table */}
            {showDataTable && (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full border-collapse border border-gray-300 text-sm">
                  <caption className="text-left font-semibold mb-2">
                    Detailed breakdown of all calculations for each outcome
                  </caption>
                  <thead>
                    <tr className="bg-gray-100">
                      <th scope="col" className="border border-gray-300 px-3 py-2 text-center">#</th>
                      <th scope="col" className="border border-gray-300 px-3 py-2 text-right">Probability</th>
                      <th scope="col" className="border border-gray-300 px-3 py-2 text-right">Random Var</th>
                      <th scope="col" className="border border-gray-300 px-3 py-2 text-right">P × X</th>
                      <th scope="col" className="border border-gray-300 px-3 py-2 text-right">Deviation</th>
                      <th scope="col" className="border border-gray-300 px-3 py-2 text-right">Deviation²</th>
                      <th scope="col" className="border border-gray-300 px-3 py-2 text-right">P × Dev²</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.validData.map((d, index) => {
                      const weightedValue = (d.probability / 100) * d.randomVariable;
                      const deviation = d.randomVariable - stats.expectedValue;
                      const deviationSquared = Math.pow(deviation, 2);
                      const varianceContribution = (d.probability / 100) * deviationSquared;
                      
                      return (
                        <tr key={index} className="hover:bg-gray-50">
                          <th scope="row" className="border border-gray-300 px-3 py-2 text-center bg-gray-50">
                            {index + 1}
                          </th>
                          <td className="border border-gray-300 px-3 py-2 text-right">
                            {d.probability.toFixed(2)}%
                          </td>
                          <td className="border border-gray-300 px-3 py-2 text-right">
                            {d.randomVariable.toFixed(2)}
                          </td>
                          <td className="border border-gray-300 px-3 py-2 text-right">
                            {weightedValue.toFixed(4)}
                          </td>
                          <td className="border border-gray-300 px-3 py-2 text-right">
                            {deviation.toFixed(4)}
                          </td>
                          <td className="border border-gray-300 px-3 py-2 text-right">
                            {deviationSquared.toFixed(6)}
                          </td>
                          <td className="border border-gray-300 px-3 py-2 text-right">
                            {varianceContribution.toFixed(6)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        )}
        
        {/* Chart Section */}
        {stats.isValid && (
          <Card title="Expected Value & Standard Deviation Visualization" className="mb-6">
            
            {/* Chart legend */}
            <div className="mb-4 flex flex-wrap gap-4 text-sm">
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 bg-gray-400 rounded"></span>
                Random Variables
              </span>
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 bg-orange-500 rounded-full"></span>
                Probability (%)
              </span>
              <span className="flex items-center gap-2">
                <span className="w-8 h-1 bg-gray-800"></span>
                Expected Value
              </span>
              <span className="flex items-center gap-2">
                <span className="w-8 h-1 bg-cyan-500"></span>
                Standard Deviation
              </span>
            </div>
            
            <div 
              className="h-[500px] w-full" 
              role="img" 
              aria-labelledby="chart-title"
              aria-describedby="chart-desc"
            >
              <div className="sr-only">
                <h3 id="chart-title">Expected Value and Standard Deviation Chart</h3>
                <p id="chart-desc">
                  Bar chart showing random variable values with probability markers. 
                  Expected value is {stats.expectedValue.toFixed(2)} and standard deviation is {stats.stdDev.toFixed(2)}.
                  Data is available in the toggleable table.
                </p>
              </div>
              
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={chartData}
                  margin={{ top: 20, right: 80, left: 20, bottom: 60 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  
                  <XAxis 
                    dataKey="index" 
                    label={{ value: 'Outcome Number', position: 'insideBottom', offset: -10 }}
                    tick={{ fontSize: 12 }}
                  />
                  
                  <YAxis 
                    yAxisId="left"
                    label={{ value: 'Random Variables', angle: -90, position: 'insideLeft' }}
                    tick={{ fontSize: 12 }}
                  />
                  
                  <YAxis 
                    yAxisId="right"
                    orientation="right"
                    domain={[0, 'auto']}
                    label={{ value: 'Probability (%)', angle: 90, position: 'insideRight' }}
                    tick={{ fontSize: 12, fill: '#f97316' }}
                    axisLine={{ stroke: '#f97316' }}
                  />
                  
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className="bg-white p-3 border border-gray-300 rounded shadow-lg">
                            <p className="font-semibold mb-2">Outcome #{data.index}</p>
                            <p className="text-sm">Random Variable: {data.randomVariable.toFixed(2)}</p>
                            <p className="text-sm text-orange-600">Probability: {data.probability.toFixed(1)}%</p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  
                  {/* Random variable bars */}
                  <Bar 
                    yAxisId="left"
                    dataKey="randomVariable" 
                    fill="#9ca3af" 
                    name="Random Variable"
                  />
                  
                  {/* Probability scatter */}
                  <Scatter
                    yAxisId="right"
                    dataKey="probability"
                    fill="#f97316"
                    name="Probability"
                    shape={<CustomProbabilityDot />}
                  />
                  
                  {/* Expected Value line */}
                  <ReferenceLine
                    yAxisId="left"
                    y={stats.expectedValue}
                    stroke="#1f2937"
                    strokeWidth={2}
                    strokeDasharray="5 5"
                  >
                    <Label 
                      value={`Expected Value: ${stats.expectedValue.toFixed(2)}`}
                      position="right"
                      fill="#1f2937"
                      fontSize={12}
                      fontWeight="bold"
                    />
                  </ReferenceLine>
                  
                  {/* Standard Deviation line */}
                  <ReferenceLine
                    yAxisId="left"
                    y={stats.stdDev}
                    stroke="#06b6d4"
                    strokeWidth={2}
                  >
                    <Label 
                      value={`Standard Deviation: ${stats.stdDev.toFixed(2)}`}
                      position="right"
                      fill="#06b6d4"
                      fontSize={12}
                      fontWeight="bold"
                    />
                  </ReferenceLine>
                  
                </ComposedChart>
              </ResponsiveContainer>
            </div>
            
            <div className="mt-4 p-3 bg-blue-50 rounded-lg text-sm">
              <p className="text-gray-700">
                <strong>Chart Interpretation:</strong> The gray bars show randomly generated variable values. 
                The orange circles indicate the probability (which you set) of each outcome occurring. 
                The horizontal dashed line represents the expected value ({stats.expectedValue.toFixed(2)}), 
                calculated as SUMPRODUCT of probabilities and random variables. The solid cyan line shows the 
                standard deviation ({stats.stdDev.toFixed(2)}), measuring dispersion from the expected value.
              </p>
            </div>
          </Card>
        )}
        
        {/* Educational Section */}
        <Card title="Understanding Expected Value with Random Variables">
          <div className="space-y-4 text-sm">
            
            <div className="p-3 bg-blue-50 rounded border border-blue-200">
              <h3 className="font-semibold text-base mb-2">💡 Learning Exercise</h3>
              <p className="text-gray-700 mb-2">
                This tool demonstrates how the SAME probability distribution applied to DIFFERENT random 
                values produces different expected values and standard deviations.
              </p>
              <ul className="list-disc ml-5 space-y-1 text-gray-700">
                <li>Set a probability distribution (e.g., equal 10% for all 10 outcomes)</li>
                <li>Click "Recalculate" multiple times to generate new random variables</li>
                <li>Observe how E(X) and σ(X) change even though probabilities stay constant</li>
                <li>Try different probability distributions (concentrated vs. spread out) and recalculate</li>
              </ul>
            </div>
            
            <div>
              <h3 className="font-semibold text-base mb-2">Expected Value E(X)</h3>
              <p className="text-gray-700">
                The expected value is calculated as the probability-weighted average: 
                <span className="font-mono bg-gray-100 px-1 ml-1">E(X) = SUMPRODUCT(Probabilities, Random Variables)</span>. 
                In Excel notation: <span className="font-mono bg-gray-100 px-1">SUMPRODUCT(P1:P10, X1:X10)</span>
              </p>
            </div>
            
            <div>
              <h3 className="font-semibold text-base mb-2">Variance σ²(X)</h3>
              <p className="text-gray-700">
                Variance measures spread around the expected value: 
                <span className="font-mono bg-gray-100 px-1 ml-1">σ²(X) = SUMPRODUCT(Probabilities, (Random Variables - E(X))²)</span>.
              </p>
            </div>
            
            <div>
              <h3 className="font-semibold text-base mb-2">Standard Deviation σ(X)</h3>
              <p className="text-gray-700">
                Standard deviation is the square root of variance: 
                <span className="font-mono bg-gray-100 px-1 ml-1">σ(X) = SQRT(Variance)</span>. 
                It's in the same units as the random variables, making it easier to interpret.
              </p>
            </div>
            
            <div className="pt-4 border-t border-gray-200">
              <p className="text-xs text-gray-600">
                <strong>CFA Program Reference:</strong> This interactive tool demonstrates the fundamental 
                concepts from Quantitative Methods related to probability distributions, expected values, 
                and measures of dispersion in investment contexts.
              </p>
            </div>
          </div>
        </Card>
        
      </main>
    </div>
  );
}