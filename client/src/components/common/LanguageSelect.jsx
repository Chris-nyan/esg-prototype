import React from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useLanguage } from '@/context/LanguageContext';
import { cn } from '@/lib/utils';

const OPTIONS = [
  ['en', '🇺🇸 English'],
  ['th', '🇹🇭 Thailand'],
  ['vi', '🇻🇳 Vietnam'],
  ['ko', '🇰🇷 Korean'],
  ['my', '🇲🇲 Myanmar'],
  ['ms', '🇲🇾 Malay'],
];

// The platform's language picker (header of the app), shared with the sign-in and pricing pages.
const LanguageSelect = ({ className }) => {
  const { lang, setLang } = useLanguage();
  return (
    <Select value={lang} onValueChange={setLang}>
      <SelectTrigger aria-label="Language" className={cn('w-[160px] bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 dark:text-slate-200 rounded-xl font-medium', className)}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="rounded-xl shadow-xl dark:bg-slate-900 dark:border-slate-800">
        {OPTIONS.map(([value, label]) => (
          <SelectItem key={value} value={value} className="dark:text-slate-200 dark:focus:bg-slate-800">{label}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
};

export default LanguageSelect;
