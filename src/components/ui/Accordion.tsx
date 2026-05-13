import React, { useState, ReactNode } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';

export const Accordion = ({ 
  title, 
  defaultExpanded = true, 
  children, 
  rightElement 
}: { 
  title: string | ReactNode, 
  defaultExpanded?: boolean, 
  children: ReactNode, 
  rightElement?: ReactNode 
}) => {
   const [expanded, setExpanded] = useState(defaultExpanded);
   return (
     <div className="space-y-3 pb-5 border-b border-zinc-800/60 last:border-0 last:pb-0">
        <div className="flex items-center justify-between group">
           <div 
             className="text-[11px] font-semibold text-zinc-300 tracking-wide cursor-pointer flex-1 flex items-center gap-2 group-hover:text-indigo-400 transition-colors uppercase"
             onClick={() => setExpanded(!expanded)}
           >
              {expanded ? <ChevronDown className="w-3.5 h-3.5 shrink-0" /> : <ChevronRight className="w-3.5 h-3.5 shrink-0" />}
              {title}
           </div>
           {rightElement && <div>{rightElement}</div>}
        </div>
        {expanded && (
          <div className="space-y-3 animate-in fade-in slide-in-from-top-1 duration-200">
            {children}
          </div>
        )}
     </div>
   );
};
