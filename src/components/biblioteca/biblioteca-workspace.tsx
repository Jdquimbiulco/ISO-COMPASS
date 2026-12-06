'use client';

import { useState } from 'react';
import { StandardSummary } from '@/services/standards.service';
import { StandardCategoryKey } from '@/data/standard-relations';
import { FamilyInteractiveMap } from './family-interactive-map';
import { BibliotecaExplorer } from './biblioteca-explorer';

interface BibliotecaWorkspaceProps {
  standards: StandardSummary[];
}

export function BibliotecaWorkspace({ standards }: BibliotecaWorkspaceProps) {
  const [activeCategory, setActiveCategory] = useState<StandardCategoryKey | 'ALL'>('ALL');

  return (
    <div className="space-y-6">
      <FamilyInteractiveMap
        standards={standards}
        activeCategory={activeCategory}
        onSelectCategory={setActiveCategory}
      />
      <BibliotecaExplorer
        standards={standards}
        activeCategory={activeCategory}
        onSelectCategory={setActiveCategory}
      />
    </div>
  );
}
