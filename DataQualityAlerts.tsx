import React, { useState, useEffect } from 'react';
import { AlertTriangle, CheckCircle, X, Eye, RefreshCw } from 'lucide-react';
import { DataQualityService } from '../services/dataQualityService';
import { DataAnomaly } from '../types/audit';
import { useFirestore } from '../hooks/useFirestore';
import { Sale, Expense, Yield, Attendance, InventoryItem } from '../types';

const DataQualityAlerts: React.FC = () => {
  const [anomalies, setAnomalies] = useState<DataAnomaly[]>([]);
  const [loading, setLoading] = useState(false);
  const [showAll, setShowAll] = useState(false);

  const { data: sales } = useFirestore<Sale>('sales');
  const { data: expenses } = useFirestore<Expense>('expenses');
  const { data: yields } = useFirestore<Yield>('yields');
  const { data: attendance } = useFirestore<Attendance>('attendance');
  const { data: inventory } = useFirestore<InventoryItem>('inventory');

  const dataQualityService = DataQualityService.getInstance();

  useEffect(() => {
    if (sales.length > 0 || expenses.length > 0 || yields.length > 0 || attendance.length > 0 || inventory.length > 0) {
      checkDataQuality();
    }
  }, [sales, expenses, yields, attendance, inventory]);

  const checkDataQuality = async () => {
    setLoading(true);
    try {
      const detectedAnomalies = dataQualityService.detectAnomalies(
        sales,
        expenses,
        yields,
        attendance,
        inventory
      );
      setAnomalies(detectedAnomalies);
    } catch (error) {
      console.error('Error checking data quality:', error);
    } finally {
      setLoading(false);
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'border-red-500 bg-red-50 text-red-800';
      case 'high': return 'border-orange-500 bg-orange-50 text-orange-800';
      case 'medium': return 'border-yellow-500 bg-yellow-50 text-yellow-800';
      case 'low': return 'border-blue-500 bg-blue-50 text-blue-800';
      default: return 'border-gray-500 bg-gray-50 text-gray-800';
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'critical':
      case 'high':
        return <AlertTriangle className="h-4 w-4" />;
      case 'medium':
        return <Eye className="h-4 w-4" />;
      case 'low':
        return <CheckCircle className="h-4 w-4" />;
      default:
        return <AlertTriangle className="h-4 w-4" />;
    }
  };

  if (anomalies.length === 0) {
    return null;
  }

  const displayedAnomalies = showAll ? anomalies : anomalies.slice(0, 3);

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-3">
          <AlertTriangle className="h-6 w-6 text-orange-500" />
          <h3 className="text-lg font-bold text-gray-900">Data Quality Alerts</h3>
          <span className="px-2 py-1 bg-orange-100 text-orange-800 rounded-full text-xs font-medium">
            {anomalies.length} issue{anomalies.length !== 1 ? 's' : ''}
          </span>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={checkDataQuality}
            disabled={loading}
            className="p-2 rounded-lg text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-all duration-300 disabled:opacity-50"
            title="Refresh data quality check"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          {anomalies.length > 3 && (
            <button
              onClick={() => setShowAll(!showAll)}
              className="text-sm text-blue-600 hover:text-blue-800 font-medium"
            >
              {showAll ? 'Show Less' : `Show All (${anomalies.length})`}
            </button>
          )}
        </div>
      </div>

      <div className="space-y-3">
        {displayedAnomalies.map(anomaly => (
          <div
            key={anomaly.id}
            className={`p-4 rounded-lg border-l-4 ${getSeverityColor(anomaly.severity)}`}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-start space-x-3 flex-1">
                {getSeverityIcon(anomaly.severity)}
                <div className="flex-1">
                  <div className="flex items-center space-x-2 mb-1">
                    <h4 className="font-semibold text-sm">{anomaly.description}</h4>
                    <span className="px-2 py-1 rounded-full text-xs font-medium bg-white/50">
                      {anomaly.severity}
                    </span>
                  </div>
                  <p className="text-xs text-gray-600 mb-2">{anomaly.suggestedAction}</p>
                  <div className="flex items-center space-x-4 text-xs text-gray-500">
                    <span>Collection: {anomaly.collection}</span>
                    <span>Detected: {anomaly.detectedAt.toLocaleTimeString()}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default DataQualityAlerts;