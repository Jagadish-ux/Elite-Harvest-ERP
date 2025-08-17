import React, { useState, useEffect } from 'react';
import { 
  Brain, 
  TrendingUp, 
  Calendar, 
  BarChart3, 
  CloudRain, 
  Lightbulb,
  ChevronRight,
  Sparkles,
  Target,
  AlertTriangle,
  CheckCircle,
  Clock,
  X,
  Maximize2,
  Minimize2
} from 'lucide-react';
import { AIService } from '../../services/aiService';
import { AIInsight, YieldForecast, CropPlan, MarketAnalysis } from '../../types/ai';
import { useFirestore } from '../../hooks/useFirestore';
import { Product, Yield, Sale, Expense, Attendance } from '../../types';
import { format } from 'date-fns';

interface AIAssistantProps {
  isOpen: boolean;
  onClose: () => void;
}

const AIAssistant: React.FC<AIAssistantProps> = ({ isOpen, onClose }) => {
  const [insights, setInsights] = useState<AIInsight[]>([]);
  const [yieldForecasts, setYieldForecasts] = useState<YieldForecast[]>([]);
  const [cropPlan, setCropPlan] = useState<CropPlan | null>(null);
  const [marketAnalysis, setMarketAnalysis] = useState<MarketAnalysis[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'insights' | 'forecast' | 'planning' | 'market'>('insights');
  const [isExpanded, setIsExpanded] = useState(false);

  const { data: products } = useFirestore<Product>('products');
  const { data: yields } = useFirestore<Yield>('yields');
  const { data: sales } = useFirestore<Sale>('sales');
  const { data: expenses } = useFirestore<Expense>('expenses');
  const { data: attendance } = useFirestore<Attendance>('attendance');

  const aiService = AIService.getInstance();

  useEffect(() => {
    if (isOpen && products.length > 0) {
      generateAIAnalysis();
    }
  }, [isOpen, products, yields, sales, expenses, attendance]);

  const generateAIAnalysis = async () => {
    setLoading(true);
    try {
      // Generate all AI insights
      const aiInsights = aiService.generateInsights(products, yields, sales, expenses, attendance);
      const forecasts = aiService.generateYieldForecast(products, yields);
      const plan = aiService.generateCropPlan(products, yields, sales, expenses);
      const market = aiService.generateMarketAnalysis(products, sales);

      setInsights(aiInsights);
      setYieldForecasts(forecasts);
      setCropPlan(plan);
      setMarketAnalysis(market);
    } catch (error) {
      console.error('Error generating AI analysis:', error);
    } finally {
      setLoading(false);
    }
  };

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case 'critical': return <AlertTriangle className="h-4 w-4 text-red-500" />;
      case 'high': return <AlertTriangle className="h-4 w-4 text-orange-500" />;
      case 'medium': return <Clock className="h-4 w-4 text-yellow-500" />;
      case 'low': return <CheckCircle className="h-4 w-4 text-green-500" />;
      default: return <Clock className="h-4 w-4 text-gray-500" />;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical': return 'border-red-500 bg-red-50';
      case 'high': return 'border-orange-500 bg-orange-50';
      case 'medium': return 'border-yellow-500 bg-yellow-50';
      case 'low': return 'border-green-500 bg-green-50';
      default: return 'border-gray-500 bg-gray-50';
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'yield_forecast': return <TrendingUp className="h-5 w-5" />;
      case 'crop_planning': return <Calendar className="h-5 w-5" />;
      case 'market_analysis': return <BarChart3 className="h-5 w-5" />;
      case 'weather_alert': return <CloudRain className="h-5 w-5" />;
      case 'optimization': return <Lightbulb className="h-5 w-5" />;
      default: return <Brain className="h-5 w-5" />;
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className={`bg-white rounded-2xl shadow-2xl transition-all duration-300 overflow-hidden ${
        isExpanded ? 'w-full h-full' : 'w-full max-w-6xl h-[90vh]'
      }`}>
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center">
              <Brain className="h-6 w-6 text-white" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-900">AI Farm Assistant</h2>
              <p className="text-gray-600">Intelligent insights for your farm operations</p>
            </div>
            <div className="flex items-center space-x-1 px-3 py-1 rounded-full bg-purple-100">
              <Sparkles className="h-4 w-4 text-purple-600" />
              <span className="text-purple-700 text-sm font-medium">AI Powered</span>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="p-2 rounded-lg text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-all duration-300"
            >
              {isExpanded ? <Minimize2 className="h-5 w-5" /> : <Maximize2 className="h-5 w-5" />}
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-all duration-300"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-200">
          {[
            { id: 'insights', label: 'AI Insights', icon: Brain },
            { id: 'forecast', label: 'Yield Forecast', icon: TrendingUp },
            { id: 'planning', label: 'Crop Planning', icon: Calendar },
            { id: 'market', label: 'Market Analysis', icon: BarChart3 }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center space-x-2 px-6 py-4 font-medium transition-all duration-300 ${
                activeTab === tab.id
                  ? 'text-purple-600 border-b-2 border-purple-600 bg-purple-50'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
              }`}
            >
              <tab.icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="flex items-center justify-center min-h-[300px]">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-4 border-purple-200 border-t-purple-600 mx-auto mb-4"></div>
                <p className="text-gray-600">AI is analyzing your farm data...</p>
              </div>
            </div>
          ) : (
            <>
              {/* AI Insights Tab */}
              {activeTab === 'insights' && (
                <div className="space-y-6 max-w-full">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xl font-bold text-gray-900">AI-Generated Insights</h3>
                    <button
                      onClick={generateAIAnalysis}
                      className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
                    >
                      Refresh Analysis
                    </button>
                  </div>
                  
                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                    {insights.map(insight => (
                      <div
                        key={insight.id}
                        className={`p-4 lg:p-6 rounded-xl border-2 ${getPriorityColor(insight.priority)} transition-all duration-300 hover:shadow-lg`}
                      >
                        <div className="flex items-start justify-between mb-4 gap-3">
                          <div className="flex items-start space-x-3 flex-1 min-w-0">
                            <div className="p-2 rounded-lg bg-white shadow-sm">
                              {getTypeIcon(insight.type)}
                            </div>
                            <div className="flex-1 min-w-0">
                              <h4 className="font-bold text-gray-900">{insight.title}</h4>
                              <p className="text-sm text-gray-600 break-words">{insight.description}</p>
                            </div>
                          </div>
                          <div className="flex-shrink-0">
                            {getPriorityIcon(insight.priority)}
                          </div>
                        </div>
                        
                        <div className="mb-4">
                          <div className="flex items-center space-x-2 mb-2">
                            <span className="text-sm text-gray-600">Confidence</span>
                            <span className="text-sm font-medium">{insight.confidence}%</span>
                            {insight.confidence < 70 && (
                              <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded-full text-xs">
                                Low Data
                              </span>
                            )}
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div
                              className={`h-2 rounded-full transition-all duration-300 ${
                                insight.confidence >= 80 ? 'bg-green-500' :
                                insight.confidence >= 60 ? 'bg-yellow-500' :
                                'bg-red-500'
                              }`}
                              style={{ width: `${insight.confidence}%` }}
                            ></div>
                          </div>
                          
                          {insight.confidence < 70 && (
                            <div className="mt-2 p-2 bg-yellow-50 border border-yellow-200 rounded-lg">
                              <p className="text-xs text-yellow-800">
                                <strong>Low Confidence:</strong> This prediction is based on limited data. 
                                Collect more historical records to improve accuracy.
                              </p>
                            </div>
                          )}
                        </div>

                        <div>
                          <h5 className="font-medium text-gray-900 mb-2">Recommendations:</h5>
                          <ul className="space-y-2">
                            {insight.recommendations.slice(0, 3).map((rec, index) => (
                              <li key={index} className="flex items-start space-x-2 text-sm text-gray-700 break-words">
                                <ChevronRight className="h-3 w-3 mt-0.5 text-purple-500 flex-shrink-0" />
                                <span className="flex-1">{rec}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Yield Forecast Tab */}
              {activeTab === 'forecast' && (
                <div className="space-y-6 max-w-full">
                  <h3 className="text-xl font-bold text-gray-900">Yield Forecasting</h3>
                  
                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                    {yieldForecasts.map(forecast => (
                      <div key={forecast.productId} className="bg-gradient-to-r from-green-50 to-emerald-50 p-4 lg:p-6 rounded-xl border border-green-200">
                        <div className="flex items-center justify-between mb-4">
                          <h4 className="text-lg font-bold text-gray-900 truncate flex-1 mr-4">{forecast.productName}</h4>
                          <div className="text-right">
                            <p className="text-2xl font-bold text-green-600">{forecast.predictedYield.toFixed(0)} kg</p>
                            <p className="text-sm text-gray-600">{forecast.confidence.toFixed(0)}% confidence</p>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4 mb-4">
                          <div className="text-center p-3 bg-white rounded-lg">
                            <p className="text-sm text-gray-600">Historical Avg</p>
                            <p className="font-bold text-gray-900">{forecast.factors.historical.toFixed(0)} kg</p>
                          </div>
                          <div className="text-center p-3 bg-white rounded-lg">
                            <p className="text-sm text-gray-600">Seasonal Factor</p>
                            <p className="font-bold text-gray-900">{(forecast.factors.seasonal * 100).toFixed(0)}%</p>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <h5 className="font-medium text-gray-900">Next 4 Weeks Forecast:</h5>
                          {forecast.timeline.slice(0, 4).map((week, index) => (
                            <div key={index} className="flex items-center justify-between p-2 bg-white rounded gap-2">
                              <span className="text-sm text-gray-600">Week {index + 1}</span>
                              <div className="flex items-center space-x-2">
                                <span className="text-sm font-medium">{week.predictedQuantity.toFixed(0)} kg</span>
                                <span className={`px-2 py-1 rounded text-xs font-medium ${
                                  week.grade === 'A' ? 'bg-green-100 text-green-800' :
                                  week.grade === 'B' ? 'bg-yellow-100 text-yellow-800' :
                                  'bg-red-100 text-red-800'
                                }`}>
                                  Grade {week.grade}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Crop Planning Tab */}
              {activeTab === 'planning' && cropPlan && (
                <div className="space-y-6 max-w-full">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xl font-bold text-gray-900">AI Crop Planning - {cropPlan.season}</h3>
                    <div className="text-right">
                      <p className="text-sm text-gray-600">Expected Revenue</p>
                      <p className="text-2xl font-bold text-green-600">₹{cropPlan.expectedRevenue.toLocaleString('en-IN')}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                    {cropPlan.crops.slice(0, 6).map(crop => (
                      <div key={crop.productId} className="bg-white p-4 lg:p-6 rounded-xl border border-gray-200 shadow-sm">
                        <div className="flex items-center justify-between mb-4">
                          <h4 className="font-bold text-gray-900 truncate flex-1 mr-2">{crop.productName}</h4>
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                            crop.riskLevel === 'low' ? 'bg-green-100 text-green-800' :
                            crop.riskLevel === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-red-100 text-red-800'
                          }`}>
                            {crop.riskLevel} risk
                          </span>
                        </div>

                        <div className="space-y-3">
                          <div className="flex justify-between">
                            <span className="text-sm text-gray-600">Recommended Area</span>
                            <span className="font-medium">{crop.recommendedArea} acres</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-sm text-gray-600">Expected Yield</span>
                            <span className="font-medium">{crop.expectedYield.toFixed(0)} kg</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-sm text-gray-600">Profitability</span>
                            <span className="font-medium text-green-600">₹{crop.profitability.toLocaleString('en-IN')}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-sm text-gray-600">Planting Date</span>
                            <span className="font-medium">{format(crop.plantingDate, 'MMM dd')}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-sm text-gray-600">Harvest Date</span>
                            <span className="font-medium">{format(crop.harvestDate, 'MMM dd')}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="bg-blue-50 p-6 rounded-xl border border-blue-200">
                    <h4 className="font-bold text-gray-900 mb-3">AI Recommendations</h4>
                    <ul className="space-y-3">
                      {cropPlan.recommendations.map((rec, index) => (
                        <li key={index} className="flex items-start space-x-2 text-gray-700 break-words">
                          <Target className="h-4 w-4 mt-0.5 text-blue-500 flex-shrink-0" />
                          <span className="flex-1">{rec}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {/* Market Analysis Tab */}
              {activeTab === 'market' && (
                <div className="space-y-6 max-w-full">
                  <h3 className="text-xl font-bold text-gray-900">Market Analysis & Price Predictions</h3>
                  
                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                    {marketAnalysis.map(analysis => (
                      <div key={analysis.productId} className="bg-white p-4 lg:p-6 rounded-xl border border-gray-200 shadow-sm">
                        <div className="flex items-center justify-between mb-4">
                          <h4 className="text-lg font-bold text-gray-900 truncate flex-1 mr-4">{analysis.productName}</h4>
                          <div className={`flex items-center space-x-1 px-3 py-1 rounded-full ${
                            analysis.priceChange > 0 ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                          }`}>
                            {analysis.priceChange > 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingUp className="h-3 w-3 rotate-180" />}
                            <span className="text-sm font-medium">{analysis.priceChange > 0 ? '+' : ''}{analysis.priceChange.toFixed(1)}%</span>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4 mb-4">
                          <div className="text-center p-3 bg-gray-50 rounded-lg">
                            <p className="text-sm text-gray-600">Current Price</p>
                            <p className="font-bold text-gray-900">₹{analysis.currentPrice.toFixed(0)}</p>
                          </div>
                          <div className="text-center p-3 bg-gray-50 rounded-lg">
                            <p className="text-sm text-gray-600">Predicted Price</p>
                            <p className="font-bold text-gray-900">₹{analysis.predictedPrice.toFixed(0)}</p>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4 mb-4">
                          <div className="text-center">
                            <p className="text-sm text-gray-600">Demand</p>
                            <span className={`inline-block px-2 py-1 rounded text-xs font-medium ${
                              analysis.demand === 'high' ? 'bg-green-100 text-green-800' :
                              analysis.demand === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                              'bg-red-100 text-red-800'
                            }`}>
                              {analysis.demand}
                            </span>
                          </div>
                          <div className="text-center">
                            <p className="text-sm text-gray-600">Supply</p>
                            <span className={`inline-block px-2 py-1 rounded text-xs font-medium ${
                              analysis.supply === 'low' ? 'bg-green-100 text-green-800' :
                              analysis.supply === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                              'bg-red-100 text-red-800'
                            }`}>
                              {analysis.supply}
                            </span>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <p className="text-sm text-gray-600">
                            <span className="block sm:inline">Best selling time: </span>
                            <span className="font-medium">{format(analysis.bestSellingTime, 'MMM dd, yyyy')}</span>
                          </p>
                          <div>
                            <p className="text-sm text-gray-600 mb-1">Market Trends:</p>
                            <ul className="space-y-2">
                              {analysis.marketTrends.map((trend, index) => (
                                <li key={index} className="text-xs text-gray-700 flex items-start space-x-1 break-words">
                                  <span className="w-1 h-1 bg-gray-400 rounded-full mt-1.5 flex-shrink-0"></span>
                                  <span className="flex-1">{trend}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default AIAssistant;