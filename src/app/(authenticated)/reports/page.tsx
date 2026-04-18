'use client';

import withAuth from '@/components/withAuth';
import ReportGeneration from '@/components/ReportGeneration';
import { FileText } from 'lucide-react';

const ReportsPage = () => {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary text-primary-foreground">
          <FileText className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-3xl font-bold">Reports</h1>
          <p className="text-muted-foreground">Generate and view business reports</p>
        </div>
      </div>
      <ReportGeneration />
    </div>
  );
};

export default withAuth(ReportsPage);

