'use client';

import { useState } from 'react';
import axiosInstance from '@/lib/axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

type ReportPeriod = 'daily' | 'weekly' | 'monthly';

const REPORT_DETAILS: Record<ReportPeriod, { title: string; description: string }> = {
  daily: {
    title: 'Daily Sales Report',
    description: 'PDF summary of all completed orders for the current day.',
  },
  weekly: {
    title: 'Weekly Sales Report',
    description: 'Review the naan shop performance for the current week.',
  },
  monthly: {
    title: 'Monthly Sales Report',
    description: 'Export a complete breakdown of this month\'s revenue.',
  },
};

const ReportGeneration = () => {
  const [downloading, setDownloading] = useState<ReportPeriod | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleDownload = async (period: ReportPeriod) => {
    try {
      setError(null);
      setDownloading(period);
      const response = await axiosInstance.get(`/reports/sales/${period}`, {
        responseType: 'blob',
      });

      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${period}-sales-report.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      const message = error?.response?.data?.message || 'Unable to download the report. Please try again.';
      setError(message);
    } finally {
      setDownloading(null);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold">Sales Reports</h2>
        <p className="text-sm text-muted-foreground">
          Generate PDF exports of completed orders for daily, weekly, or monthly insights.
        </p>
      </div>

      {error && <p className="text-sm text-red-500">{error}</p>}

      <div className="grid gap-4 md:grid-cols-3">
        {(Object.keys(REPORT_DETAILS) as ReportPeriod[]).map((period) => {
          const { title, description } = REPORT_DETAILS[period];
          const isDownloading = downloading === period;
          return (
            <Card key={period}>
              <CardHeader>
                <CardTitle>{title}</CardTitle>
                <CardDescription>{description}</CardDescription>
              </CardHeader>
              <CardContent className="flex justify-end">
                <Button onClick={() => handleDownload(period)} disabled={isDownloading}>
                  {isDownloading ? 'Preparing...' : 'Download PDF'}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export default ReportGeneration;
