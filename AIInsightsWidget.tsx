import React, { useState, useEffect } from 'react';
import { Brain, TrendingUp, AlertTriangle, Lightbulb, ChevronRight } from 'lucide-react';
import { AIService } from '../../services/aiService';
import { AIInsight } from '../../types/ai';
import { useFirestore } from '../../hooks/useFirestore';
import { Product, Yield, Sale, Expense, Attendance } from '../../types';

interface AIInsightsWidgetProps {
  onOpenAssistant: () => void;
}

const AIInsightsWidget: React.FC<AIInsightsWidgetProps> = ({ onOpenAssistant }) => {
  const [insights, setInsights] = useState<AIInsight[]>([]);
  const [loading, setLoading] = useState(false);

  const { data: products } = useFirestore<Product>('products');
  const { data: yields } = useFirestore<Yield>('yields');
  const { data: sales } = useFirestore<Sale>('sales');
  const { data: expenses } = useFirestore<Expense>('expenses');
  const { data: attendance } = useFirestore<Attendance>('attendance');

  const aiService = AIService.getInstance();

  useEffect(() => {
    if (products.length > 0) {
      generateQuickInsights();
    }
  }, [products, yields, sales, expenses, attendance]);

  const generateQuickInsights = async () => {
    setLoading(true);
    try {
      const aiInsights = aiService.generateInsights(products, yields, sales, expenses, attendance);
      // Show only top 3 insights for the widget
      setInsights(aiInsights.slice(0, 3));
    } catch (error) {
      console.error('Error generating quick insights:', error);
    } finally {
      setLoading(false);
    }
  };

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case 'critical': return <AlertTriangle className="h-4 w-4 text-red-500" />;
      case 'high': return <AlertTriangle className="h-4 w-4 text-orange-500" />;
      case 'medium': return <TrendingUp className="h-4 w-4 text-yellow-500" />;
      case 'low': return <Lightbulb className="h-4 w-4 text-green-500" />;
      default: return <Brain className="h-4 w-4 text-gray-500" />;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical': return 'border-l-red-500 bg-red-50';
      case 'high': return 'border-l-orange-500 bg-orange-50';
      case 'medium': return 'border-l-yellow-500 bg-yellow-50';
      case 'low': return 'border-l-green-500 bg-green-50';
      default: return 'border-l-gray-500 bg-gray-50';
    }
  };

  return (
    <div className="premium-card hover-lift slide-up">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center shadow-lg floating">
            <Brain className="h-6 w-6 text-white" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-white">AI Insights</h3>
            <p className="text-white/70 text-sm">Smart recommendations for your farm</p>
          </div>
        </div>
        <button
          onClick={onOpenAssistant}
          className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-all duration-300 text-sm font-medium"
        >
          View All
        </button>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="animate-pulse">
              <div className="h-16 bg-white/10 rounded-lg"></div>
            </div>
          ))}
        </div>
      ) : insights.length > 0 ? (
        <div className="space-y-4">
          {insights.map(insight => (
            <div
              key={insight.id}
              className={`p-4 rounded-lg border-l-4 ${getPriorityColor(insight.priority)} cursor-pointer hover:shadow-md transition-all duration-300`}
              onClick={onOpenAssistant}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start space-x-3 flex-1">
                  {getPriorityIcon(insight.priority)}
                  <div className="flex-1">
                    <h4 className="font-semibold text-gray-900 text-sm">{insight.title}</h4>
                    <p className="text-gray-600 text-xs mt-1">{insight.description}</p>
                    <div className="flex items-center mt-2">
                      <div className="w-16 bg-gray-200 rounded-full h-1.5">
                        <div
                          className="bg-purple-600 h-1.5 rounded-full"
                          style={{ width: `${insight.confidence}%` }}
                        ></div>
                      </div>
                      <span className="text-xs text-gray-500 ml-2">{insight.confidence}%</span>
                    </div>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-gray-400" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-8">
          <Brain className="h-12 w-12 text-white/40 mx-auto mb-3" />
          <p className="text-white/60 text-sm">No insights available yet</p>
          <p className="text-white/40 text-xs mt-1">Add more data to get AI recommendations</p>
        </div>
      )}

      {insights.length > 0 && (
        <div className="mt-6 pt-4 border-t border-white/10">
          <button
            onClick={onOpenAssistant}
            className="w-full flex items-center justify-center space-x-2 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg hover:shadow-lg transition-all duration-300"
          >
            <Brain className="h-4 w-4" />
            <span className="font-medium">Open AI Assistant</span>
          </button>
        </div>
      )}
    </div>
  );
};

export default AIInsightsWidget;