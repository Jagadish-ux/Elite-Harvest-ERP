import { 
  AIInsight, 
  YieldForecast, 
  CropPlan, 
  MarketAnalysis, 
  WeatherAlert, 
  OptimizationSuggestion 
} from '../types/ai';
import { Product, Yield, Sale, Expense, Attendance } from '../types';
import { addDays, subDays, format, startOfMonth, endOfMonth } from 'date-fns';

export class AIService {
  private static instance: AIService;

  public static getInstance(): AIService {
    if (!AIService.instance) {
      AIService.instance = new AIService();
    }
    return AIService.instance;
  }

  // Generate yield forecast based on historical data
  generateYieldForecast(
    products: Product[], 
    yields: Yield[], 
    timeframe: number = 90
  ): YieldForecast[] {
    return products.map(product => {
      const productYields = yields.filter(y => y.productId === product.id);
      const recentYields = productYields.filter(y => 
        new Date(y.date) >= subDays(new Date(), 365)
      );

      // Calculate historical average
      const avgYield = recentYields.length > 0 
        ? recentYields.reduce((sum, y) => sum + y.quantity, 0) / recentYields.length
        : 100;

      // Seasonal factor (simplified)
      const month = new Date().getMonth();
      const seasonalFactor = this.getSeasonalFactor(month);

      // Weather factor (simulated)
      const weatherFactor = 0.9 + Math.random() * 0.2; // 0.9 to 1.1

      // Soil health factor (simulated)
      const soilFactor = 0.95 + Math.random() * 0.1; // 0.95 to 1.05

      const predictedYield = avgYield * seasonalFactor * weatherFactor * soilFactor;
      const confidence = Math.min(95, 60 + (recentYields.length * 5));

      // Generate timeline
      const timeline = Array.from({ length: timeframe / 7 }, (_, i) => ({
        date: addDays(new Date(), i * 7),
        predictedQuantity: predictedYield * (0.8 + Math.random() * 0.4),
        grade: this.predictGrade(seasonalFactor, weatherFactor)
      }));

      return {
        productId: product.id,
        productName: product.name,
        predictedYield,
        confidence,
        factors: {
          historical: avgYield,
          seasonal: seasonalFactor,
          weather: weatherFactor,
          soil: soilFactor
        },
        timeline
      };
    });
  }

  // Generate crop planning recommendations
  generateCropPlan(
    products: Product[],
    yields: Yield[],
    sales: Sale[],
    expenses: Expense[],
    totalFarmArea: number = 100
  ): CropPlan {
    const season = this.getCurrentSeason();
    const cropRecommendations = products.map(product => {
      // Calculate profitability
      const productSales = sales.filter(s => s.productId === product.id);
      const avgPrice = productSales.length > 0
        ? productSales.reduce((sum, s) => sum + s.pricePerUnit, 0) / productSales.length
        : product.pricePerUnit || 0;

      const productYields = yields.filter(y => y.productId === product.id);
      const avgYield = productYields.length > 0
        ? productYields.reduce((sum, y) => sum + y.quantity, 0) / productYields.length
        : 50;

      // Calculate costs (simplified)
      const productExpenses = expenses.filter(e => 
        e.description.toLowerCase().includes(product.name.toLowerCase())
      );
      const avgCost = productExpenses.length > 0
        ? productExpenses.reduce((sum, e) => sum + e.amount, 0) / productExpenses.length
        : avgPrice * 0.4;

      const profitability = (avgPrice * avgYield) - avgCost;
      const riskLevel = this.assessRiskLevel(product, yields);

      return {
        productId: product.id,
        productName: product.name,
        recommendedArea: this.calculateRecommendedArea(profitability, totalFarmArea),
        plantingDate: this.getOptimalPlantingDate(product.name, season),
        harvestDate: this.getOptimalHarvestDate(product.name, season),
        expectedYield: avgYield,
        profitability,
        riskLevel
      };
    }).sort((a, b) => b.profitability - a.profitability);

    const totalRecommendedArea = cropRecommendations.reduce((sum, c) => sum + c.recommendedArea, 0);
    const expectedRevenue = cropRecommendations.reduce((sum, c) => sum + (c.profitability * c.recommendedArea), 0);

    return {
      id: `plan_${Date.now()}`,
      season,
      crops: cropRecommendations,
      totalArea: totalRecommendedArea,
      expectedRevenue,
      recommendations: this.generatePlanningRecommendations(cropRecommendations)
    };
  }

  // Generate market analysis
  generateMarketAnalysis(products: Product[], sales: Sale[]): MarketAnalysis[] {
    return products.map(product => {
      const productSales = sales.filter(s => s.productId === product.id);
      const recentSales = productSales.filter(s => 
        new Date(s.saleDate) >= subDays(new Date(), 30)
      );

      const currentPrice = recentSales.length > 0
        ? recentSales.reduce((sum, s) => sum + s.pricePerUnit, 0) / recentSales.length
        : product.pricePerUnit || 0;

      // Predict price change (simplified algorithm)
      const priceChange = (Math.random() - 0.5) * 0.2; // -10% to +10%
      const predictedPrice = currentPrice * (1 + priceChange);

      const demand = this.assessDemand(recentSales);
      const supply = this.assessSupply(product);

      return {
        productId: product.id,
        productName: product.name,
        currentPrice,
        predictedPrice,
        priceChange: priceChange * 100,
        demand,
        supply,
        bestSellingTime: this.predictBestSellingTime(product.name),
        marketTrends: this.generateMarketTrends(product, priceChange)
      };
    });
  }

  // Generate weather alerts
  generateWeatherAlerts(): WeatherAlert[] {
    const alerts: WeatherAlert[] = [];
    
    // Simulate weather alerts
    const weatherTypes = ['rain', 'drought', 'frost', 'storm', 'heat'] as const;
    const randomType = weatherTypes[Math.floor(Math.random() * weatherTypes.length)];
    
    if (Math.random() > 0.7) { // 30% chance of weather alert
      alerts.push({
        type: randomType,
        severity: Math.random() > 0.5 ? 'medium' : 'high',
        startDate: addDays(new Date(), Math.floor(Math.random() * 7)),
        endDate: addDays(new Date(), Math.floor(Math.random() * 7) + 7),
        affectedCrops: ['Tomatoes', 'Potatoes', 'Onions'],
        recommendations: this.getWeatherRecommendations(randomType),
        preparationTime: 24 + Math.floor(Math.random() * 48)
      });
    }

    return alerts;
  }

  // Generate optimization suggestions
  generateOptimizationSuggestions(
    yields: Yield[],
    expenses: Expense[],
    attendance: Attendance[]
  ): OptimizationSuggestion[] {
    const suggestions: OptimizationSuggestion[] = [];

    // Irrigation optimization
    if (expenses.some(e => e.category === 'Utilities')) {
      suggestions.push({
        category: 'irrigation',
        title: 'Smart Irrigation System',
        description: 'Implement drip irrigation to reduce water usage by 30-40%',
        potentialSavings: 15000,
        implementationCost: 50000,
        roi: 3.33,
        timeframe: '6-12 months',
        steps: [
          'Conduct soil moisture analysis',
          'Install drip irrigation system',
          'Set up automated timers',
          'Monitor water usage'
        ]
      });
    }

    // Labor optimization
    const avgAttendance = attendance.length > 0 
      ? attendance.filter(a => a.status === 'present').length / attendance.length
      : 0.8;

    if (avgAttendance < 0.85) {
      suggestions.push({
        category: 'labor',
        title: 'Attendance Improvement Program',
        description: 'Implement incentive programs to improve attendance rates',
        potentialSavings: 8000,
        implementationCost: 2000,
        roi: 4.0,
        timeframe: '3-6 months',
        steps: [
          'Analyze attendance patterns',
          'Create incentive structure',
          'Implement tracking system',
          'Monitor improvements'
        ]
      });
    }

    // Fertilizer optimization
    if (expenses.some(e => e.category === 'Fertilizers')) {
      suggestions.push({
        category: 'fertilizer',
        title: 'Precision Fertilizer Application',
        description: 'Use soil testing to optimize fertilizer usage and reduce costs',
        potentialSavings: 12000,
        implementationCost: 5000,
        roi: 2.4,
        timeframe: '1-2 seasons',
        steps: [
          'Conduct comprehensive soil testing',
          'Create fertilizer application map',
          'Train staff on precision application',
          'Monitor soil health improvements'
        ]
      });
    }

    return suggestions.sort((a, b) => b.roi - a.roi);
  }

  // Generate comprehensive AI insights
  generateInsights(
    products: Product[],
    yields: Yield[],
    sales: Sale[],
    expenses: Expense[],
    attendance: Attendance[]
  ): AIInsight[] {
    const insights: AIInsight[] = [];

    // Yield forecast insights
    const yieldForecasts = this.generateYieldForecast(products, yields);
    yieldForecasts.forEach(forecast => {
      // Enhanced confidence thresholds and explanations
      const minConfidence = yields.length < 5 ? 50 : 70; // Lower threshold for limited data
      
      if (forecast.confidence > minConfidence) {
        const dataQualityNote = yields.length < 5 
          ? ' (Limited historical data - collect more yield records for better accuracy)'
          : '';
          
        insights.push({
          id: `yield_${forecast.productId}_${Date.now()}`,
          type: 'yield_forecast',
          title: `${forecast.productName} Yield Prediction`,
          description: `Expected yield: ${forecast.predictedYield.toFixed(0)} kg with ${forecast.confidence.toFixed(0)}% confidence${dataQualityNote}`,
          confidence: forecast.confidence,
          priority: forecast.confidence > 85 ? 'high' : yields.length < 5 ? 'low' : 'medium',
          data: forecast,
          recommendations: [
            `Prepare storage for approximately ${forecast.predictedYield.toFixed(0)} kg`,
            yields.length < 5 
              ? 'Record more yield data to improve prediction accuracy'
              : 'Monitor weather conditions closely',
            'Ensure adequate labor availability for harvest',
            `Confidence based on ${yields.filter(y => y.productId === forecast.productId).length} historical records`
          ],
          createdAt: new Date(),
          validUntil: addDays(new Date(), 30)
        });
      }
    });

    // Market analysis insights
    const marketAnalysis = this.generateMarketAnalysis(products, sales);
    marketAnalysis.forEach(analysis => {
      if (Math.abs(analysis.priceChange) > 5) {
        const salesCount = sales.filter(s => s.productId === analysis.productId).length;
        const confidenceNote = salesCount < 3 
          ? ' (Based on limited sales data - predictions may be less accurate)'
          : '';
          
        insights.push({
          id: `market_${analysis.productId}_${Date.now()}`,
          type: 'market_analysis',
          title: `${analysis.productName} Price ${analysis.priceChange > 0 ? 'Increase' : 'Decrease'}`,
          description: `Price expected to ${analysis.priceChange > 0 ? 'rise' : 'fall'} by ${Math.abs(analysis.priceChange).toFixed(1)}%${confidenceNote}`,
          confidence: salesCount < 3 ? 60 : 75,
          priority: Math.abs(analysis.priceChange) > 10 ? 'high' : salesCount < 3 ? 'low' : 'medium',
          data: analysis,
          recommendations: analysis.priceChange > 0 
            ? [
                'Consider increasing production', 
                'Delay sales if possible', 
                'Secure more buyers',
                salesCount < 3 ? 'Record more sales to improve market analysis' : 'Monitor market trends closely'
              ]
            : [
                'Harvest and sell quickly', 
                'Focus on quality', 
                'Explore value-added products',
                salesCount < 3 ? 'Increase sales frequency for better market insights' : 'Consider alternative markets'
              ],
          createdAt: new Date(),
          validUntil: addDays(new Date(), 14)
        });
      }
    });

    // Weather alerts
    const weatherAlerts = this.generateWeatherAlerts();
    weatherAlerts.forEach(alert => {
      insights.push({
        id: `weather_${alert.type}_${Date.now()}`,
        type: 'weather_alert',
        title: `${alert.type.charAt(0).toUpperCase() + alert.type.slice(1)} Alert`,
        description: `${alert.severity} ${alert.type} expected from ${format(alert.startDate, 'MMM dd')}`,
        confidence: 80,
        priority: alert.severity === 'extreme' ? 'critical' : alert.severity === 'high' ? 'high' : 'medium',
        data: alert,
        recommendations: alert.recommendations,
        createdAt: new Date(),
        validUntil: alert.endDate
      });
    });

    // Optimization insights
    const optimizations = this.generateOptimizationSuggestions(yields, expenses, attendance);
    optimizations.slice(0, 3).forEach(opt => {
      insights.push({
        id: `opt_${opt.category}_${Date.now()}`,
        type: 'optimization',
        title: opt.title,
        description: `Potential savings: ₹${opt.potentialSavings.toLocaleString('en-IN')} with ROI of ${opt.roi.toFixed(1)}x`,
        confidence: 85,
        priority: opt.roi > 3 ? 'high' : 'medium',
        data: opt,
        recommendations: opt.steps,
        createdAt: new Date()
      });
    });

    return insights.sort((a, b) => {
      const priorityOrder = { critical: 4, high: 3, medium: 2, low: 1 };
      return priorityOrder[b.priority] - priorityOrder[a.priority];
    });
  }

  // Helper methods
  private getSeasonalFactor(month: number): number {
    // Simplified seasonal factors for different months
    const factors = [0.7, 0.8, 0.9, 1.1, 1.2, 1.3, 1.2, 1.1, 1.0, 0.9, 0.8, 0.7];
    return factors[month] || 1.0;
  }

  private predictGrade(seasonalFactor: number, weatherFactor: number): 'A' | 'B' | 'C' {
    const qualityScore = (seasonalFactor + weatherFactor) / 2;
    if (qualityScore > 1.1) return 'A';
    if (qualityScore > 0.95) return 'B';
    return 'C';
  }

  private getCurrentSeason(): string {
    const month = new Date().getMonth();
    if (month >= 2 && month <= 4) return 'Spring';
    if (month >= 5 && month <= 7) return 'Summer';
    if (month >= 8 && month <= 10) return 'Autumn';
    return 'Winter';
  }

  private calculateRecommendedArea(profitability: number, totalArea: number): number {
    const maxArea = totalArea * 0.4; // Max 40% for any single crop
    const minArea = totalArea * 0.05; // Min 5% for diversity
    const recommendedRatio = Math.max(0.05, Math.min(0.4, profitability / 100000));
    return Math.round(totalArea * recommendedRatio);
  }

  private getOptimalPlantingDate(productName: string, season: string): Date {
    // Simplified planting calendar
    const baseDate = new Date();
    const daysToAdd = Math.floor(Math.random() * 30) + 15; // 15-45 days from now
    return addDays(baseDate, daysToAdd);
  }

  private getOptimalHarvestDate(productName: string, season: string): Date {
    const plantingDate = this.getOptimalPlantingDate(productName, season);
    const growthPeriod = 60 + Math.floor(Math.random() * 60); // 60-120 days
    return addDays(plantingDate, growthPeriod);
  }

  private assessRiskLevel(product: Product, yields: Yield[]): 'low' | 'medium' | 'high' {
    const productYields = yields.filter(y => y.productId === product.id);
    if (productYields.length < 3) return 'high';
    
    const variance = this.calculateVariance(productYields.map(y => y.quantity));
    if (variance < 100) return 'low';
    if (variance < 500) return 'medium';
    return 'high';
  }

  private calculateVariance(values: number[]): number {
    const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
    const squaredDiffs = values.map(val => Math.pow(val - mean, 2));
    return squaredDiffs.reduce((sum, val) => sum + val, 0) / values.length;
  }

  private generatePlanningRecommendations(crops: any[]): string[] {
    const recommendations = [
      'Diversify crops to reduce risk',
      'Consider market demand when planning',
      'Ensure adequate water supply for all crops',
      'Plan labor requirements for peak seasons'
    ];

    if (crops.length > 5) {
      recommendations.push('Consider reducing crop variety for better management');
    }

    return recommendations;
  }

  private assessDemand(sales: Sale[]): 'low' | 'medium' | 'high' {
    if (sales.length > 10) return 'high';
    if (sales.length > 5) return 'medium';
    return 'low';
  }

  private assessSupply(product: Product): 'low' | 'medium' | 'high' {
    // Simplified supply assessment
    return Math.random() > 0.6 ? 'high' : Math.random() > 0.3 ? 'medium' : 'low';
  }

  private predictBestSellingTime(productName: string): Date {
    // Simplified prediction - usually 2-4 weeks from now
    return addDays(new Date(), 14 + Math.floor(Math.random() * 14));
  }

  private generateMarketTrends(product: Product, priceChange: number): string[] {
    const trends = [];
    
    if (priceChange > 0.05) {
      trends.push('Increasing demand in urban markets');
      trends.push('Supply shortage expected');
    } else if (priceChange < -0.05) {
      trends.push('Market saturation observed');
      trends.push('Consider alternative sales channels');
    } else {
      trends.push('Stable market conditions');
      trends.push('Good time for consistent sales');
    }

    return trends;
  }

  private getWeatherRecommendations(weatherType: string): string[] {
    const recommendations: Record<string, string[]> = {
      rain: [
        'Ensure proper drainage in fields',
        'Cover harvested crops',
        'Delay fertilizer application'
      ],
      drought: [
        'Implement water conservation measures',
        'Increase irrigation frequency',
        'Consider drought-resistant varieties'
      ],
      frost: [
        'Cover sensitive crops',
        'Use frost protection methods',
        'Harvest mature crops immediately'
      ],
      storm: [
        'Secure equipment and structures',
        'Harvest ready crops',
        'Prepare for power outages'
      ],
      heat: [
        'Increase irrigation',
        'Provide shade for sensitive crops',
        'Adjust working hours for laborers'
      ]
    };

    return recommendations[weatherType] || ['Monitor conditions closely'];
  }
}