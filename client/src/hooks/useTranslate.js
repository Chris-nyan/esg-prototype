import en from "@/locales/en.json";
import th from "@/locales/th.json";
import vi from "@/locales/vi.json";
import ko from "@/locales/ko.json";
import my from "@/locales/my.json";
import ms from "@/locales/ms.json";
import { useLanguage } from "@/context/LanguageContext"; // ✅ ADD THIS

const translations = { en, th, vi, ko, my, ms };

export const useTranslate = () => {
    const { lang } = useLanguage();

    return function(key) {
        if (!translations[lang]) return key;

        var keys = key.split(".");
        var value = translations[lang];

        for (var i = 0; i < keys.length; i++) {
            if (value[keys[i]] === undefined) {
                return key;
            }
            value = value[keys[i]];
        }

        return value;
    };
};