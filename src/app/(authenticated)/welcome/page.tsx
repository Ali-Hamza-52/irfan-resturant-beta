'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSelector } from 'react-redux';
import { RootState } from '@/lib/redux/store';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ChefHat, ArrowRight } from 'lucide-react';
import withAuth from '@/components/withAuth';

interface QuranVerse {
  arabic: string;
  urdu: string;
  surah: string;
  verse: string;
}

const quranVerses: QuranVerse[] = [
  {
    arabic: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
    urdu: 'اللہ کے نام سے جو بہت مہربان، نہایت رحم والا ہے',
    surah: 'الفاتحہ',
    verse: '1:1',
  },
  {
    arabic: 'وَمَا أُوتِيتُم مِّن شَيْءٍ فَمَتَاعُ الْحَيَاةِ الدُّنْيَا',
    urdu: 'اور جو کچھ تمہیں دیا گیا ہے وہ دنیوی زندگی کا فائدہ ہے',
    surah: 'الشوریٰ',
    verse: '42:36',
  },
  {
    arabic: 'وَاللَّهُ خَيْرٌ حَافِظًا وَهُوَ أَرْحَمُ الرَّاحِمِينَ',
    urdu: 'اور اللہ بہترین محافظ ہے اور وہ سب سے زیادہ رحم کرنے والا ہے',
    surah: 'یوسف',
    verse: '12:64',
  },
  {
    arabic: 'وَمَن يَتَّقِ اللَّهَ يَجْعَل لَّهُ مَخْرَجًا',
    urdu: 'اور جو شخص اللہ سے ڈرتا ہے، اللہ اس کے لیے نکلنے کا راستہ بنا دیتا ہے',
    surah: 'الطلاق',
    verse: '65:2',
  },
  {
    arabic: 'وَرَزَقَكُم مِّنَ الطَّيِّبَاتِ',
    urdu: 'اور تمہیں پاکیزہ چیزوں سے رزق دیا',
    surah: 'النحل',
    verse: '16:114',
  },
  {
    arabic: 'وَمَا تَوْفِيقِي إِلَّا بِاللَّهِ',
    urdu: 'اور میری کامیابی صرف اللہ کی مدد سے ہے',
    surah: 'ھود',
    verse: '11:88',
  },
  {
    arabic: 'وَاللَّهُ يُحِبُّ الْمُحْسِنِينَ',
    urdu: 'اور اللہ نیکی کرنے والوں سے محبت کرتا ہے',
    surah: 'البقرہ',
    verse: '2:195',
  },
  {
    arabic: 'وَمَا أَصَابَكُم مِّن مُّصِيبَةٍ فَبِمَا كَسَبَتْ أَيْدِيكُمْ',
    urdu: 'اور تمہیں جو مصیبت پہنچتی ہے وہ تمہارے اپنے اعمال کی وجہ سے ہے',
    surah: 'الشوریٰ',
    verse: '42:30',
  },
  {
    arabic: 'وَمَن يَتَّقِ اللَّهَ يَجْعَل لَّهُ مِنْ أَمْرِهِ يُسْرًا',
    urdu: 'اور جو شخص اللہ سے ڈرتا ہے، اللہ اس کے کام کو آسان بنا دیتا ہے',
    surah: 'الطلاق',
    verse: '65:4',
  },
  {
    arabic: 'وَاللَّهُ خَيْرٌ رَّازِقًا',
    urdu: 'اور اللہ بہترین رزق دینے والا ہے',
    surah: 'المائدہ',
    verse: '5:114',
  },
  {
    arabic: 'وَمَا أَنتُم بِمُعْجِزِينَ فِي الْأَرْضِ',
    urdu: 'اور تم زمین میں اللہ کو عاجز نہیں کر سکتے',
    surah: 'الشوریٰ',
    verse: '42:31',
  },
  {
    arabic: 'وَاللَّهُ غَنِيٌّ حَمِيدٌ',
    urdu: 'اور اللہ بے نیاز اور قابل تعریف ہے',
    surah: 'البقرہ',
    verse: '2:267',
  },
];

const WelcomePage = () => {
  const router = useRouter();
  const { user } = useSelector((state: RootState) => state.auth);
  const [currentVerseIndex, setCurrentVerseIndex] = useState(0);
  const [fadeIn, setFadeIn] = useState(true);

  useEffect(() => {
    // Set initial random verse
    const randomIndex = Math.floor(Math.random() * quranVerses.length);
    setCurrentVerseIndex(randomIndex);

    // Change verse every minute (60000ms)
    const interval = setInterval(() => {
      setFadeIn(false);
      setTimeout(() => {
        setCurrentVerseIndex((prev) => (prev + 1) % quranVerses.length);
        setFadeIn(true);
      }, 300); // Fade out duration
    }, 60000);

    return () => clearInterval(interval);
  }, []);

  const handleContinue = () => {
    router.push('/dashboard');
  };

  const currentVerse = quranVerses[currentVerseIndex];

  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-background via-muted/20 to-background p-4">
      <div className="absolute inset-0 bg-grid-pattern opacity-5" />
      <Card className="w-full max-w-4xl shadow-2xl border-2 relative z-10">
        <CardContent className="p-8 md:p-12">
          <div className="text-center space-y-8">
            {/* Welcome Header */}
            <div className="space-y-4">
              <div className="flex justify-center">
                <div className="flex items-center justify-center w-20 h-20 rounded-full bg-primary/10">
                  <ChefHat className="w-10 h-10 text-primary" />
                </div>
              </div>
              <div>
                <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-2">
                  خوش آمدید
                </h1>
                <h2 className="text-3xl md:text-4xl font-bold text-primary mb-2">
                  Welcome
                </h2>
                {user && (
                  <p className="text-xl text-muted-foreground capitalize">
                    {user.username}
                  </p>
                )}
              </div>
            </div>

            {/* Quran Verse Section */}
            <div
              className={`space-y-6 transition-opacity duration-500 ${
                fadeIn ? 'opacity-100' : 'opacity-0'
              }`}
            >
              <div className="bg-gradient-to-br from-primary/5 to-primary/10 rounded-lg p-8 border border-primary/20">
                {/* Arabic Text */}
                <div className="mb-6">
                  <p className="text-3xl md:text-4xl font-arabic text-center leading-relaxed text-foreground">
                    {currentVerse.arabic}
                  </p>
                </div>

                {/* Urdu Translation */}
                <div className="mb-4">
                  <p className="text-xl md:text-2xl text-center text-muted-foreground leading-relaxed">
                    {currentVerse.urdu}
                  </p>
                </div>

                {/* Surah and Verse Info */}
                <div className="text-center text-sm text-muted-foreground">
                  <p>
                    {currentVerse.surah} - {currentVerse.verse}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default withAuth(WelcomePage);

