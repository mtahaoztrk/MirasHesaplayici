import { FontAwesome5, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { PieChart } from 'react-native-chart-kit';
import mobileAds, { AdEventType, InterstitialAd, MaxAdContentRating, TestIds } from 'react-native-google-mobile-ads';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HesaplamaSonucu, SiraciyyeMotoru, Varisler } from '../logic';

// --- UYGUNSUZ REKLAMLARI FİLTRELEME (SADECE GENEL İZLEYİCİ - G) ---
mobileAds().setRequestConfiguration({
  maxAdContentRating: MaxAdContentRating.G,
});

// --- VERSİYON VE PLAY STORE BİLGİLERİ ---
const APP_VERSION = '1.2.0';
const PLAY_STORE_URL = 'market://details?id=com.erlivion.MirasHesaplayici';
const VERSION_CHECK_URL = 'https://raw.githubusercontent.com/mtahaoztrk/MirasHesaplayici/main/version.json';

const adUnitId = __DEV__ ? TestIds.INTERSTITIAL : 'ca-app-pub-2172632283744022/5062435235';

const interstitial = InterstitialAd.createForAdRequest(adUnitId, {
  keywords: ['finance', 'calculator', 'islamic', 'education'],
});

// --- TASARIM TOKENLARI ---
const COLORS = {
  bg: '#0B1220',
  surface: '#111B2E',
  surfaceAlt: '#16223A',
  inset: '#0E1728',
  border: 'rgba(148, 163, 184, 0.16)',
  borderStrong: 'rgba(148, 163, 184, 0.28)',
  primary: '#2DD4BF',
  primarySoft: 'rgba(45, 212, 191, 0.12)',
  onPrimary: '#04221F',
  gold: '#E8B04B',
  goldSoft: 'rgba(232, 176, 75, 0.12)',
  goldBorder: 'rgba(232, 176, 75, 0.35)',
  text: '#F1F5F9',
  subtext: '#A3B1C6',
  muted: '#7C8BA1',
  success: '#34D399',
  successSoft: 'rgba(52, 211, 153, 0.12)',
  danger: '#F87171',
  dangerSoft: 'rgba(248, 113, 113, 0.12)',
};

const SPACE = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };
const RADIUS = { sm: 10, md: 14, lg: 20, pill: 999 };

const PIE_COLORS = ['#2DD4BF', '#E8B04B', '#F87171', '#60A5FA', '#A78BFA', '#F472B6', '#34D399', '#FB923C', '#818CF8', '#22D3EE'];

const HADISLER = [
  { arapca: 'فَأَعْطِ كُلَّ ذِي حَقٍّ حَقَّهُ', turkce: 'Her hak sahibine hakkını ver. (Selmân-ı Fârisî\'nin sözü; Peygamberimiz "Selmân doğru söyledi" buyurarak onaylamıştır.)', kaynak: 'Buhârî, Savm 51; Edeb 86' },
  { arapca: 'أَلْحِقُوا الْفَرَائِضَ بِأَهْلِهَا فَمَا بَقِيَ فَهُوَ لِأَوْلَى رَجُلٍ ذَكَرٍ', turkce: 'Miras paylarını sahiplerine verin. Kalan, en yakın erkek akrabaya aittir.', kaynak: 'Buhârî, Ferâiz 5' },
  { arapca: 'لَا يَرِثُ الْمُسْلِمُ الْكَافِرَ وَلَا الْكَافِرُ الْمُسْلِمَ', turkce: 'Müslüman kâfire, kâfir de Müslümana mirasçı olamaz.', kaynak: 'Buhârî, Ferâiz 26; Müslim, Ferâiz 1' },
  { arapca: 'تَعَلَّمُوا الْفَرَائِضَ وَعَلِّمُوهَا، فَإِنَّهُ نِصْفُ الْعِلْمِ', turkce: 'Ferâizi öğrenin ve öğretin; çünkü o ilmin yarısıdır.', kaynak: 'İbn Mâce, Ferâiz 1' },
  { arapca: 'إِنَّ اللَّهَ قَدْ أَعْطَى كُلَّ ذِي حَقٍّ حَقَّهُ فَلَا وَصِيَّةَ لِوَارِثٍ', turkce: 'Allah her hak sahibine hakkını vermiştir; artık mirasçıya vasiyet yoktur.', kaynak: 'Ebû Dâvûd, Vesâyâ 6; Tirmizî, Vesâyâ 5' },
  { arapca: 'الثُّلُثُ وَالثُّلُثُ كَثِيرٌ، إِنَّكَ أَنْ تَذَرَ وَرَثَتَكَ أَغْنِيَاءَ خَيْرٌ مِنْ أَنْ تَذَرَهُمْ عَالَةً يَتَكَفَّفُونَ النَّاسَ', turkce: 'Üçte bir; üçte bir de çoktur. Mirasçılarını zengin bırakman, onları insanlara el açar halde bırakmandan hayırlıdır.', kaynak: 'Buhârî, Vesâyâ 2; Müslim, Vasiyyet 5' },
  { arapca: 'مَنْ تَرَكَ مَالًا فَلِوَرَثَتِهِ', turkce: 'Kim mal bırakırsa, o mal mirasçılarınındır.', kaynak: 'Buhârî, Ferâiz 4; Müslim, Ferâiz 14' },
  { arapca: 'الْقَاتِلُ لَا يَرِثُ', turkce: 'Katil (öldürdüğü kişiye) mirasçı olamaz.', kaynak: 'Tirmizî, Ferâiz 17; İbn Mâce, Diyât 14' },
  { arapca: 'الْخَالُ وَارِثُ مَنْ لَا وَارِثَ لَهُ', turkce: 'Dayı, mirasçısı olmayanın mirasçısıdır.', kaynak: 'Ebû Dâvûd, Ferâiz 8; Tirmizî, Ferâiz 12' },
  { arapca: 'إِذَا اسْتَهَلَّ الْمَوْلُودُ وُرِّثَ', turkce: 'Yeni doğan bebek ses çıkarırsa (canlı doğarsa) mirasçı olur.', kaynak: 'Ebû Dâvûd, Ferâiz 15' },
  { arapca: 'أَعْطِ ابْنَتَيْ سَعْدٍ الثُّلُثَيْنِ وَأَعْطِ أُمَّهُمَا الثُّمُنَ وَمَا بَقِيَ فَهُوَ لَكَ', turkce: "Sa'd'ın iki kızına üçte iki, annelerine sekizde bir ver; kalan senindir.", kaynak: 'Tirmizî, Ferâiz 3; Ebû Dâvûd, Ferâiz 4' },
  { arapca: 'لِلِابْنَةِ النِّصْفُ وَلِابْنَةِ الِابْنِ السُّدُسُ تَكْمِلَةَ الثُّلُثَيْنِ وَمَا بَقِيَ فَلِلْأُخْتِ', turkce: "Kıza yarım, oğlun kızına üçte ikiyi tamamlamak için altıda bir; kalan kız kardeşindir. (İbn Mes'ûd, Peygamberimizin hükmü olarak nakleder.)", kaynak: 'Buhârî, Ferâiz 8' },
  { arapca: 'الْوَلَاءُ لِمَنْ أَعْتَقَ', turkce: 'Velâ (azat edilenin mirası) azat edene aittir.', kaynak: 'Buhârî, Ferâiz 19; Müslim, Itk 6' },
];

const LABELS: Record<string, string> = {
  koca: 'Koca', kari: 'Zevce', ogul: 'Oğul', kiz: 'Kız', ogul_oglu: 'Oğlun Oğlu', ogul_kizi: 'Oğlun Kızı', ogul_oglunun_oglu: 'Oğlun Oğlunun Oğlu',
  baba: 'Baba', anne: 'Anne', dede: 'Dede', nine_anne: 'Nine (Anne)', nine_baba: 'Nine (Baba)',
  erkek_kardes_oz: 'Öz Erkek Kardeş', kiz_kardes_oz: 'Öz Kız Kardeş', erkek_kardes_baba: 'Baba Bir Erkek Kardeş', kiz_kardes_baba: 'Baba Bir Kız Kardeş',
  kardes_anne: 'Anne Bir Kardeş', erkek_kardes_oz_oglu: 'Öz Kardeş Oğlu', erkek_kardes_baba_oglu: 'Baba Bir Kardeş Oğlu', amca: 'Amca', amca_oglu: 'Amca Oğlu',
};
const getLabel = (key: string) => LABELS[key] || key;

type IconLib = 'Ion' | 'FA' | 'MCI';
interface InputItem { key: string; icon: any; iconLib: IconLib }
interface InputGroup { title: string; subtitle: string; icon: any; items: InputItem[] }

const INPUT_GROUPS: InputGroup[] = [
  {
    title: 'Eşler', subtitle: 'Koca veya en fazla 4 zevce', icon: 'heart-outline',
    items: [{ key: 'koca', icon: 'human-male', iconLib: 'MCI' }, { key: 'kari', icon: 'human-female', iconLib: 'MCI' }],
  },
  {
    title: 'Çocuklar & Torunlar', subtitle: 'Alt soy (Furû)', icon: 'people-outline',
    items: [
      { key: 'ogul', icon: 'human-male-height-variant', iconLib: 'MCI' }, { key: 'kiz', icon: 'human-female-girl', iconLib: 'MCI' },
      { key: 'ogul_oglu', icon: 'child', iconLib: 'FA' }, { key: 'ogul_kizi', icon: 'child', iconLib: 'FA' }, { key: 'ogul_oglunun_oglu', icon: 'baby', iconLib: 'FA' },
    ],
  },
  {
    title: 'Üst Soy', subtitle: 'Usûl', icon: 'git-network-outline',
    items: [
      { key: 'baba', icon: 'male', iconLib: 'FA' }, { key: 'anne', icon: 'female', iconLib: 'FA' }, { key: 'dede', icon: 'account-tie', iconLib: 'MCI' },
      { key: 'nine_anne', icon: 'account-tie-voice', iconLib: 'MCI' }, { key: 'nine_baba', icon: 'account-tie-voice', iconLib: 'MCI' },
    ],
  },
  {
    title: 'Kardeşler & Amcalar', subtitle: 'Yan soy (Havâşî)', icon: 'git-branch-outline',
    items: [
      { key: 'erkek_kardes_oz', icon: 'account-multiple', iconLib: 'MCI' }, { key: 'kiz_kardes_oz', icon: 'account-multiple-outline', iconLib: 'MCI' },
      { key: 'erkek_kardes_baba', icon: 'handshake', iconLib: 'FA' }, { key: 'kiz_kardes_baba', icon: 'handshake', iconLib: 'FA' },
      { key: 'kardes_anne', icon: 'users', iconLib: 'FA' }, { key: 'erkek_kardes_oz_oglu', icon: 'user-graduate', iconLib: 'FA' },
      { key: 'erkek_kardes_baba_oglu', icon: 'user-graduate', iconLib: 'FA' }, { key: 'amca', icon: 'account-tie-outline', iconLib: 'MCI' },
      { key: 'amca_oglu', icon: 'user-tie', iconLib: 'FA' },
    ],
  },
];

const renderIcon = (lib: IconLib, name: any, size: number, color: string) => {
  if (lib === 'MCI') return <MaterialCommunityIcons name={name} size={size} color={color} />;
  if (lib === 'FA') return <FontAwesome5 name={name} size={size} color={color} />;
  return <Ionicons name={name} size={size} color={color} />;
};

// Varis başına üst sınır ve eş çakışması
const maxFor = (key: string, inputs: Varisler): number => {
  if (key === 'koca') return (inputs.kari || 0) > 0 ? 0 : 1;
  if (key === 'kari') return (inputs.koca || 0) > 0 ? 0 : 4;
  if (key === 'anne' || key === 'baba') return 1;
  return 99;
};

// "1.500.000", "1500000,50", "1500.5" gibi girdileri sayıya çevirir
const parseWealth = (raw: string): number => {
  let s = raw.replace(/[\s₺]/g, '');
  if (!s) return NaN;
  if (s.includes(',')) {
    s = s.replace(/\./g, '').replace(',', '.');
  } else {
    const dots = (s.match(/\./g) || []).length;
    if (dots > 1 || /\.\d{3}$/.test(s)) s = s.replace(/\./g, '');
  }
  return parseFloat(s);
};

const formatMoney = (val: number) =>
  val.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ₺';

export default function MirasApp() {
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();
  const scrollRef = useRef<ScrollView>(null);
  const wealthFocused = useRef(false);

  const [inputs, setInputs] = useState<Varisler>({});
  const [wealth, setWealth] = useState<string>('');
  const [result, setResult] = useState<HesaplamaSonucu | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [hadisIndex, setHadisIndex] = useState(0);
  const [adLoaded, setAdLoaded] = useState(false);
  const [calcCount, setCalcCount] = useState(0);
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  const checkRating = async () => {
    try {
      const hasRated = await AsyncStorage.getItem('hasRatedApp');
      if (hasRated !== 'true') {
        setTimeout(() => {
          Alert.alert(
            'Bizi Değerlendirin',
            "Miras Hesaplayıcı uygulamasını faydalı buldunuz mu? Play Store'da bize 5 yıldız vererek daha fazla kişiye ulaşmamıza destek olabilirsiniz.",
            [
              { text: 'Daha Sonra', style: 'cancel' },
              {
                text: 'Puan Ver',
                onPress: async () => {
                  await AsyncStorage.setItem('hasRatedApp', 'true');
                  Linking.openURL(PLAY_STORE_URL);
                },
              },
            ]
          );
        }, 1000);
      }
    } catch {
      console.log('Puanlama durumu okunamadı.');
    }
  };

  useEffect(() => {
    const checkForUpdates = async () => {
      try {
        const response = await fetch(VERSION_CHECK_URL + '?t=' + new Date().getTime());
        const data = await response.json();
        if (data.latestVersion && data.latestVersion !== APP_VERSION) {
          Alert.alert(
            'Yeni Sürüm Mevcut!',
            'Miras Hesaplayıcı uygulamasının yeni kurallar ve düzeltmeler içeren güncel sürümü yayınlandı. Hatalı hesaplamaların önüne geçmek için lütfen uygulamayı güncelleyin.',
            [{ text: 'Şimdi Güncelle', onPress: () => Linking.openURL(PLAY_STORE_URL) }],
            { cancelable: false }
          );
        }
      } catch {
        console.log('Versiyon kontrolü yapılamadı.');
      }
    };
    checkForUpdates();

    const unsubscribeLoaded = interstitial.addAdEventListener(AdEventType.LOADED, () => setAdLoaded(true));
    const unsubscribeClosed = interstitial.addAdEventListener(AdEventType.CLOSED, () => {
      setAdLoaded(false);
      interstitial.load();
      checkRating();
    });
    interstitial.load();
    return () => { unsubscribeLoaded(); unsubscribeClosed(); };
  }, []);

  // Klavye açıldığında mal varlığı kutusunu görünür alana kaydır
  useEffect(() => {
    const showEvt = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvt = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const s = Keyboard.addListener(showEvt, () => {
      setKeyboardOpen(true);
      if (wealthFocused.current) {
        setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);
      }
    });
    const h = Keyboard.addListener(hideEvt, () => setKeyboardOpen(false));
    return () => { s.remove(); h.remove(); };
  }, []);

  const updateInput = (key: string, delta: number) => {
    setInputs(prev => {
      const current = prev[key] || 0;
      if (delta > 0 && current >= maxFor(key, prev)) return prev;
      const next = Math.max(0, current + delta);
      if (next === current) return prev;
      return { ...prev, [key]: next };
    });
  };

  const clear = () => { setInputs({}); setWealth(''); setResult(null); Keyboard.dismiss(); };

  const totalHeirs = useMemo(() => Object.values(inputs).reduce((a, b) => a + (b || 0), 0), [inputs]);

  const handleCalculate = () => {
    Keyboard.dismiss();
    if (totalHeirs === 0) {
      Alert.alert('Varis seçilmedi', 'Hesaplama için lütfen en az bir varis ekleyin.');
      return;
    }
    const motor = new SiraciyyeMotoru();
    motor.yukle(inputs);
    setResult(motor.hesapla());
    setCalcCount(prev => prev + 1);
    setModalVisible(true);
  };

  const handleCloseModal = () => {
    setModalVisible(false);
    if (calcCount > 0 && calcCount % 10 === 0 && adLoaded) {
      interstitial.show();
    } else {
      checkRating();
    }
  };

  const numericWealth = parseWealth(wealth);
  const isValidWealth = !isNaN(numericWealth) && numericWealth > 0;

  const chartData = useMemo(() => {
    if (!result) return [];
    const data: any[] = [];
    let colorIndex = 0;
    Object.entries(result.paylar).forEach(([key, fraction]) => {
      if (fraction.n > 0) {
        const adet = inputs[key] || 1;
        data.push({
          name: `${getLabel(key)}${adet > 1 ? ` (${adet})` : ''}`,
          population: parseFloat(((fraction.n / fraction.d) * 100).toFixed(2)),
          color: PIE_COLORS[colorIndex % PIE_COLORS.length],
          legendFontColor: COLORS.subtext,
          legendFontSize: 12,
        });
        colorIndex++;
      }
    });
    return data;
  }, [result, inputs]);

  const heirColor = (key: string) => {
    const idx = chartData.findIndex(d => d.name.startsWith(getLabel(key)));
    return idx >= 0 ? PIE_COLORS[idx % PIE_COLORS.length] : COLORS.primary;
  };

  const hadis = HADISLER[hadisIndex];
  const nextHadis = () => setHadisIndex(i => (i + 1) % HADISLER.length);
  const prevHadis = () => setHadisIndex(i => (i - 1 + HADISLER.length) % HADISLER.length);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />

      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        {/* Başlık */}
        <View style={styles.header}>
          <View style={styles.headerIcon}>
            <MaterialCommunityIcons name="scale-balance" size={22} color={COLORS.primary} />
          </View>
          <View style={styles.flex}>
            <Text style={styles.headerTitle} accessibilityRole="header">Mîrâs Hesaplayıcı</Text>
            <Text style={styles.headerSubtitle}>Ferâiz ilmine göre paylaştırma</Text>
          </View>
        </View>

        <ScrollView
          ref={scrollRef}
          style={styles.flex}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          {/* Hadis kartı */}
          <View style={styles.hadisCard}>
            <View style={styles.hadisTopRow}>
              <View style={styles.hadisBadge}>
                <MaterialCommunityIcons name="book-open-page-variant-outline" size={14} color={COLORS.gold} />
                <Text style={styles.hadisBadgeText}>Hadîs-i Şerîf</Text>
              </View>
              <Text style={styles.hadisCounter}>{hadisIndex + 1} / {HADISLER.length}</Text>
            </View>
            <Text style={styles.hadisArapca}>{hadis.arapca}</Text>
            <Text style={styles.hadisTurkce}>“{hadis.turkce}”</Text>
            <View style={styles.hadisBottomRow}>
              <Text style={styles.hadisKaynak}>{hadis.kaynak}</Text>
              <View style={styles.hadisNav}>
                <Pressable onPress={prevHadis} hitSlop={8} accessibilityRole="button" accessibilityLabel="Önceki hadis"
                  style={({ pressed }) => [styles.hadisNavBtn, pressed && styles.pressed]}>
                  <Ionicons name="chevron-back" size={18} color={COLORS.gold} />
                </Pressable>
                <Pressable onPress={nextHadis} hitSlop={8} accessibilityRole="button" accessibilityLabel="Sonraki hadis"
                  style={({ pressed }) => [styles.hadisNavBtn, pressed && styles.pressed]}>
                  <Ionicons name="chevron-forward" size={18} color={COLORS.gold} />
                </Pressable>
              </View>
            </View>
          </View>

          {/* Varis grupları */}
          {INPUT_GROUPS.map(group => {
            const groupCount = group.items.reduce((a, it) => a + (inputs[it.key] || 0), 0);
            return (
              <View key={group.title} style={styles.groupCard}>
                <View style={styles.groupHeader}>
                  <Ionicons name={group.icon} size={18} color={COLORS.primary} />
                  <View style={styles.flex}>
                    <Text style={styles.groupTitle}>{group.title}</Text>
                    <Text style={styles.groupSubtitle}>{group.subtitle}</Text>
                  </View>
                  {groupCount > 0 && (
                    <View style={styles.countPill}><Text style={styles.countPillText}>{groupCount}</Text></View>
                  )}
                </View>

                <View style={styles.itemsList}>
                  {group.items.map(item => {
                    const value = inputs[item.key] || 0;
                    const active = value > 0;
                    const canAdd = value < maxFor(item.key, inputs);
                    const canRemove = value > 0;
                    const label = getLabel(item.key);
                    return (
                      <View key={item.key} style={[styles.itemRow, active && styles.itemRowActive]}>
                        <View style={styles.itemLabelContainer}>
                          <View style={[styles.itemIcon, active && styles.itemIconActive]}>
                            {renderIcon(item.iconLib, item.icon, 15, active ? COLORS.primary : COLORS.muted)}
                          </View>
                          <Text style={[styles.itemLabel, active && styles.itemLabelActive]} numberOfLines={2}>{label}</Text>
                        </View>
                        <View style={styles.stepper}>
                          <Pressable
                            onPress={() => updateInput(item.key, -1)}
                            disabled={!canRemove}
                            hitSlop={6}
                            accessibilityRole="button"
                            accessibilityLabel={`${label} azalt`}
                            accessibilityState={{ disabled: !canRemove }}
                            style={({ pressed }) => [styles.stepBtn, !canRemove && styles.stepBtnDisabled, pressed && styles.pressed]}
                          >
                            <Ionicons name="remove" size={18} color={COLORS.text} />
                          </Pressable>
                          <Text style={[styles.stepValue, active && styles.stepValueActive]} accessibilityLabel={`${label}: ${value}`}>{value}</Text>
                          <Pressable
                            onPress={() => updateInput(item.key, 1)}
                            disabled={!canAdd}
                            hitSlop={6}
                            accessibilityRole="button"
                            accessibilityLabel={`${label} artır`}
                            accessibilityState={{ disabled: !canAdd }}
                            style={({ pressed }) => [styles.stepBtn, styles.stepBtnAdd, !canAdd && styles.stepBtnDisabled, pressed && styles.pressed]}
                          >
                            <Ionicons name="add" size={18} color={canAdd ? COLORS.onPrimary : COLORS.text} />
                          </Pressable>
                        </View>
                      </View>
                    );
                  })}
                </View>
              </View>
            );
          })}

          {/* Mal varlığı */}
          <View style={styles.groupCard}>
            <View style={styles.groupHeader}>
              <Ionicons name="wallet-outline" size={18} color={COLORS.primary} />
              <View style={styles.flex}>
                <Text style={styles.groupTitle}>Toplam Mal Varlığı</Text>
                <Text style={styles.groupSubtitle}>İsteğe bağlı — girerseniz tutarlar da hesaplanır</Text>
              </View>
            </View>
            <View style={[styles.wealthInputWrapper, isValidWealth && styles.wealthInputActive]}>
              <Text style={styles.currency}>₺</Text>
              <TextInput
                style={styles.wealthInput}
                placeholder="Örn: 1.500.000"
                placeholderTextColor={COLORS.muted}
                keyboardType="decimal-pad"
                returnKeyType="done"
                value={wealth}
                onChangeText={setWealth}
                onFocus={() => {
                  wealthFocused.current = true;
                  setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 250);
                }}
                onBlur={() => { wealthFocused.current = false; }}
                accessibilityLabel="Toplam mal varlığı"
              />
              {wealth.length > 0 && (
                <Pressable onPress={() => setWealth('')} hitSlop={10} accessibilityRole="button" accessibilityLabel="Tutarı temizle">
                  <Ionicons name="close-circle" size={20} color={COLORS.muted} />
                </Pressable>
              )}
            </View>
            {isValidWealth && <Text style={styles.wealthPreview}>{formatMoney(numericWealth)}</Text>}
            {wealth.length > 0 && !isValidWealth && <Text style={styles.wealthError}>Geçerli bir tutar girin.</Text>}
          </View>

          {!keyboardOpen && (
            <Pressable style={styles.githubFooter} onPress={() => Linking.openURL('https://github.com/mtahaoztrk/MirasHesaplayici')}
              accessibilityRole="link">
              <Ionicons name="logo-github" size={16} color={COLORS.muted} />
              <Text style={styles.githubFooterText}>mtahaoztrk/MirasHesaplayici</Text>
            </Pressable>
          )}
        </ScrollView>

        {/* Alt aksiyon çubuğu: klavye açıkken klavyenin hemen üstünde durur */}
        <View style={[styles.actionBar, { paddingBottom: keyboardOpen ? SPACE.md : Math.max(insets.bottom, SPACE.md) }]}>
          <View style={styles.actionSummary}>
            <Text style={styles.actionSummaryValue}>{totalHeirs}</Text>
            <Text style={styles.actionSummaryLabel}>varis</Text>
          </View>
          <Pressable onPress={clear} accessibilityRole="button" accessibilityLabel="Temizle"
            style={({ pressed }) => [styles.clearBtn, pressed && styles.pressed]}>
            <Ionicons name="refresh" size={20} color={COLORS.subtext} />
          </Pressable>
          <Pressable onPress={handleCalculate} accessibilityRole="button"
            style={({ pressed }) => [styles.calcBtn, totalHeirs === 0 && styles.calcBtnIdle, pressed && styles.pressed]}>
            <Text style={styles.calcBtnText}>Payları Hesapla</Text>
            <Ionicons name="arrow-forward" size={18} color={COLORS.onPrimary} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>

      {/* Sonuç */}
      <Modal animationType="slide" transparent visible={modalVisible} onRequestClose={handleCloseModal} statusBarTranslucent>
        <View style={styles.modalOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={handleCloseModal} accessibilityLabel="Sonucu kapat" />
          <View style={[styles.modalContent, { paddingBottom: insets.bottom }]}>
            <View style={styles.grabber} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalHeaderTitle}>Paylaşım Sonucu</Text>
              <Pressable onPress={handleCloseModal} hitSlop={10} accessibilityRole="button" accessibilityLabel="Kapat"
                style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}>
                <Ionicons name="close" size={22} color={COLORS.subtext} />
              </Pressable>
            </View>

            <ScrollView contentContainerStyle={styles.modalScroll} showsVerticalScrollIndicator={false}>
              {result && (
                <View style={styles.summaryRow}>
                  <View style={[styles.summaryTile, styles.summaryTileGold]}>
                    <Text style={styles.summaryLabel}>Asıl Mesele</Text>
                    <Text style={[styles.summaryValue, { color: COLORS.gold }]}>{result.ortakPayda}</Text>
                  </View>
                  <View style={styles.summaryTile}>
                    <Text style={styles.summaryLabel}>{isValidWealth ? 'Tereke' : 'Toplam Varis'}</Text>
                    <Text style={[styles.summaryValue, isValidWealth && styles.summaryValueSmall]} numberOfLines={1} adjustsFontSizeToFit>
                      {isValidWealth ? formatMoney(numericWealth) : totalHeirs}
                    </Text>
                  </View>
                </View>
              )}

              {chartData.length > 0 && (
                <View style={styles.chartCard}>
                  <PieChart
                    data={chartData}
                    width={screenWidth - 48}
                    height={180}
                    chartConfig={{ color: (o = 1) => `rgba(255,255,255,${o})` }}
                    accessor="population"
                    backgroundColor="transparent"
                    paddingLeft="0"
                    absolute
                  />
                </View>
              )}

              <Text style={styles.sectionLabel}>Varislerin Payları</Text>
              {result && Object.entries(result.paylar).map(([key, fraction]) => {
                if (fraction.n === 0) return null;
                const adet = inputs[key] || 1;
                const ortakPayda = result.ortakPayda;
                const bireyselPay = result.bireyselPaylar[key];
                const oran = fraction.n / fraction.d;
                const grupMoney = isValidWealth ? numericWealth * oran : 0;
                const color = heirColor(key);
                return (
                  <View key={key} style={styles.heirCard}>
                    <View style={styles.heirTop}>
                      <View style={[styles.heirDot, { backgroundColor: color }]} />
                      <Text style={styles.heirName}>{getLabel(key)}</Text>
                      {adet > 1 && <View style={styles.heirCount}><Text style={styles.heirCountText}>×{adet}</Text></View>}
                      <Text style={styles.heirPercent}>%{(oran * 100).toFixed(1)}</Text>
                    </View>
                    <View style={styles.progressTrack}>
                      <View style={[styles.progressFill, { width: `${Math.min(oran * 100, 100)}%`, backgroundColor: color }]} />
                    </View>
                    <View style={styles.heirStats}>
                      <View style={styles.heirStat}>
                        <Text style={styles.heirStatLabel}>Eşitlenmiş pay</Text>
                        <Text style={styles.heirStatValue}>{(fraction.n * ortakPayda) / fraction.d} / {ortakPayda}</Text>
                      </View>
                      {isValidWealth && (
                        <View style={[styles.heirStat, styles.alignEnd]}>
                          <Text style={styles.heirStatLabel}>{adet > 1 ? 'Grup toplamı' : 'Tutar'}</Text>
                          <Text style={[styles.heirStatValue, { color: COLORS.primary }]}>{formatMoney(grupMoney)}</Text>
                        </View>
                      )}
                    </View>
                    {adet > 1 && bireyselPay && (
                      <View style={styles.perPerson}>
                        <Ionicons name="person-outline" size={14} color={COLORS.success} />
                        <Text style={styles.perPersonLabel}>Kişi başı</Text>
                        <Text style={styles.perPersonFrac}>
                          {(bireyselPay.n * ortakPayda) / bireyselPay.d}/{ortakPayda} · %{((bireyselPay.n / bireyselPay.d) * 100).toFixed(1)}
                        </Text>
                        {isValidWealth && <Text style={styles.perPersonMoney}>{formatMoney(grupMoney / adet)}</Text>}
                      </View>
                    )}
                  </View>
                );
              })}

              {result && result.logs.length > 0 && (
                <View style={styles.logsContainer}>
                  <View style={styles.logsHeader}>
                    <MaterialCommunityIcons name="text-box-search-outline" size={18} color={COLORS.primary} />
                    <Text style={styles.logsTitle}>Mantık ve Deliller</Text>
                  </View>
                  {result.logs.map((log, i) => {
                    const formattedLog = log.replace(/Karı/g, 'Zevce').replace(/karı/g, 'zevce');
                    const isAvl = formattedLog.includes('AVL');
                    return (
                      <View key={i} style={[styles.logRow, isAvl && styles.logRowAvl]}>
                        <View style={[styles.logBullet, isAvl && { backgroundColor: COLORS.danger }]} />
                        <Text style={[styles.logText, isAvl && styles.avlLogText]}>{formattedLog}</Text>
                      </View>
                    );
                  })}
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  alignEnd: { alignItems: 'flex-end' },
  pressed: { opacity: 0.7 },
  container: { flex: 1, backgroundColor: COLORS.bg },

  header: { flexDirection: 'row', alignItems: 'center', gap: SPACE.md, paddingHorizontal: SPACE.lg + 4, paddingVertical: SPACE.md + 2 },
  headerIcon: { width: 42, height: 42, borderRadius: RADIUS.md, backgroundColor: COLORS.primarySoft, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(45, 212, 191, 0.25)' },
  headerTitle: { fontSize: 20, fontWeight: '800', color: COLORS.text, letterSpacing: 0.3 },
  headerSubtitle: { fontSize: 13, color: COLORS.subtext, marginTop: 2 },

  scrollContent: { paddingHorizontal: SPACE.lg, paddingTop: SPACE.xs, paddingBottom: SPACE.xl },

  hadisCard: { backgroundColor: COLORS.goldSoft, borderRadius: RADIUS.lg, padding: SPACE.lg, marginBottom: SPACE.lg, borderWidth: 1, borderColor: COLORS.goldBorder },
  hadisTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACE.md },
  hadisBadge: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  hadisBadgeText: { fontSize: 12, fontWeight: '700', color: COLORS.gold, letterSpacing: 0.6, textTransform: 'uppercase' },
  hadisCounter: { fontSize: 12, color: COLORS.gold, fontVariant: ['tabular-nums'] },
  hadisArapca: { fontSize: 21, lineHeight: 36, color: COLORS.gold, textAlign: 'right', writingDirection: 'rtl', marginBottom: SPACE.sm, fontFamily: Platform.OS === 'ios' ? 'Geeza Pro' : 'serif' },
  hadisTurkce: { fontSize: 15, lineHeight: 23, color: COLORS.text, marginBottom: SPACE.md },
  hadisBottomRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: COLORS.goldBorder, paddingTop: SPACE.sm },
  hadisKaynak: { fontSize: 12, color: COLORS.subtext, flex: 1 },
  hadisNav: { flexDirection: 'row', gap: SPACE.sm },
  hadisNavBtn: { width: 36, height: 36, borderRadius: RADIUS.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(232, 176, 75, 0.14)' },

  groupCard: { backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, padding: SPACE.lg, marginBottom: SPACE.lg, borderWidth: 1, borderColor: COLORS.border },
  groupHeader: { flexDirection: 'row', alignItems: 'center', gap: SPACE.md, marginBottom: SPACE.md },
  groupTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  groupSubtitle: { fontSize: 12, color: COLORS.subtext, marginTop: 2 },
  countPill: { minWidth: 26, height: 26, paddingHorizontal: 8, borderRadius: RADIUS.pill, backgroundColor: COLORS.primarySoft, alignItems: 'center', justifyContent: 'center' },
  countPillText: { color: COLORS.primary, fontWeight: '800', fontSize: 13 },

  itemsList: { gap: SPACE.sm },
  itemRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: COLORS.inset, paddingVertical: SPACE.sm, paddingLeft: SPACE.md, paddingRight: SPACE.sm, borderRadius: RADIUS.md, borderWidth: 1, borderColor: 'transparent', minHeight: 56 },
  itemRowActive: { borderColor: 'rgba(45, 212, 191, 0.35)', backgroundColor: 'rgba(45, 212, 191, 0.06)' },
  itemLabelContainer: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: SPACE.md, paddingRight: SPACE.sm },
  itemIcon: { width: 32, height: 32, borderRadius: RADIUS.sm, backgroundColor: COLORS.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  itemIconActive: { backgroundColor: COLORS.primarySoft },
  itemLabel: { fontSize: 15, color: COLORS.subtext, flexShrink: 1 },
  itemLabelActive: { color: COLORS.text, fontWeight: '600' },

  stepper: { flexDirection: 'row', alignItems: 'center', gap: SPACE.xs },
  stepBtn: { width: 40, height: 40, borderRadius: RADIUS.sm, backgroundColor: COLORS.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  stepBtnAdd: { backgroundColor: COLORS.primary },
  stepBtnDisabled: { opacity: 0.35, backgroundColor: COLORS.surfaceAlt },
  stepValue: { fontSize: 17, fontWeight: '700', color: COLORS.muted, minWidth: 30, textAlign: 'center', fontVariant: ['tabular-nums'] },
  stepValueActive: { color: COLORS.primary },

  wealthInputWrapper: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm, backgroundColor: COLORS.inset, paddingHorizontal: SPACE.lg, borderRadius: RADIUS.md, borderWidth: 1, borderColor: COLORS.borderStrong, height: 56 },
  wealthInputActive: { borderColor: 'rgba(45, 212, 191, 0.5)' },
  currency: { fontSize: 18, fontWeight: '700', color: COLORS.subtext },
  wealthInput: { flex: 1, color: COLORS.text, fontSize: 18, fontWeight: '700', paddingVertical: 0 },
  wealthPreview: { marginTop: SPACE.sm, fontSize: 13, color: COLORS.primary, fontWeight: '600' },
  wealthError: { marginTop: SPACE.sm, fontSize: 13, color: COLORS.danger },

  githubFooter: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, paddingVertical: SPACE.md, minHeight: 44 },
  githubFooterText: { color: COLORS.muted, fontSize: 13 },

  actionBar: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm, paddingHorizontal: SPACE.lg, paddingTop: SPACE.md, backgroundColor: COLORS.bg, borderTopWidth: 1, borderTopColor: COLORS.border },
  actionSummary: { alignItems: 'center', minWidth: 44, paddingRight: SPACE.xs },
  actionSummaryValue: { fontSize: 20, fontWeight: '800', color: COLORS.text, fontVariant: ['tabular-nums'] },
  actionSummaryLabel: { fontSize: 11, color: COLORS.subtext, marginTop: -2 },
  clearBtn: { width: 52, height: 52, borderRadius: RADIUS.md, backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center' },
  calcBtn: { flex: 1, height: 52, borderRadius: RADIUS.md, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: SPACE.sm },
  calcBtnIdle: { opacity: 0.85 },
  calcBtnText: { color: COLORS.onPrimary, fontWeight: '800', fontSize: 16, letterSpacing: 0.2 },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(2, 6, 15, 0.82)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: COLORS.bg, borderTopLeftRadius: 24, borderTopRightRadius: 24, height: '88%', paddingHorizontal: SPACE.lg, borderWidth: 1, borderColor: COLORS.border },
  grabber: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: COLORS.borderStrong, marginTop: SPACE.sm },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: SPACE.md },
  modalHeaderTitle: { fontSize: 19, fontWeight: '800', color: COLORS.text },
  closeBtn: { width: 40, height: 40, borderRadius: RADIUS.pill, backgroundColor: COLORS.surface, alignItems: 'center', justifyContent: 'center' },
  modalScroll: { paddingBottom: SPACE.xl },

  summaryRow: { flexDirection: 'row', gap: SPACE.md, marginBottom: SPACE.lg },
  summaryTile: { flex: 1, backgroundColor: COLORS.surface, borderRadius: RADIUS.md, padding: SPACE.lg, borderWidth: 1, borderColor: COLORS.border },
  summaryTileGold: { backgroundColor: COLORS.goldSoft, borderColor: COLORS.goldBorder },
  summaryLabel: { fontSize: 12, color: COLORS.subtext, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.6 },
  summaryValue: { fontSize: 28, fontWeight: '900', color: COLORS.text, marginTop: SPACE.xs, fontVariant: ['tabular-nums'] },
  summaryValueSmall: { fontSize: 18, marginTop: SPACE.sm },

  chartCard: { backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, paddingVertical: SPACE.md, marginBottom: SPACE.lg, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border },

  sectionLabel: { fontSize: 13, fontWeight: '700', color: COLORS.subtext, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: SPACE.sm },
  heirCard: { backgroundColor: COLORS.surface, borderRadius: RADIUS.md, padding: SPACE.lg, marginBottom: SPACE.sm, borderWidth: 1, borderColor: COLORS.border },
  heirTop: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm },
  heirDot: { width: 10, height: 10, borderRadius: 5 },
  heirName: { fontSize: 16, fontWeight: '700', color: COLORS.text, flexShrink: 1 },
  heirCount: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: RADIUS.pill, backgroundColor: COLORS.surfaceAlt },
  heirCountText: { fontSize: 12, fontWeight: '700', color: COLORS.subtext },
  heirPercent: { marginLeft: 'auto', fontSize: 16, fontWeight: '800', color: COLORS.text, fontVariant: ['tabular-nums'] },
  progressTrack: { height: 6, borderRadius: 3, backgroundColor: COLORS.surfaceAlt, marginTop: SPACE.md, overflow: 'hidden' },
  progressFill: { height: 6, borderRadius: 3 },
  heirStats: { flexDirection: 'row', justifyContent: 'space-between', marginTop: SPACE.md, gap: SPACE.md },
  heirStat: { flexShrink: 1 },
  heirStatLabel: { fontSize: 12, color: COLORS.subtext },
  heirStatValue: { fontSize: 15, fontWeight: '700', color: COLORS.text, marginTop: 2, fontVariant: ['tabular-nums'] },
  perPerson: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginTop: SPACE.md, padding: SPACE.md, borderRadius: RADIUS.sm, backgroundColor: COLORS.successSoft },
  perPersonLabel: { fontSize: 13, fontWeight: '700', color: COLORS.success },
  perPersonFrac: { fontSize: 13, color: COLORS.text, fontVariant: ['tabular-nums'] },
  perPersonMoney: { marginLeft: 'auto', fontSize: 16, fontWeight: '900', color: COLORS.success, fontVariant: ['tabular-nums'] },

  logsContainer: { marginTop: SPACE.lg, padding: SPACE.lg, backgroundColor: COLORS.surface, borderRadius: RADIUS.md, borderWidth: 1, borderColor: COLORS.border },
  logsHeader: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm, marginBottom: SPACE.md },
  logsTitle: { color: COLORS.text, fontSize: 16, fontWeight: '700' },
  logRow: { flexDirection: 'row', gap: SPACE.sm, marginBottom: SPACE.sm, alignItems: 'flex-start' },
  logRowAvl: { backgroundColor: COLORS.dangerSoft, padding: SPACE.sm, borderRadius: RADIUS.sm },
  logBullet: { width: 6, height: 6, borderRadius: 3, backgroundColor: COLORS.primary, marginTop: 8 },
  logText: { flex: 1, color: COLORS.subtext, lineHeight: 21, fontSize: 14 },
  avlLogText: { color: COLORS.danger, fontWeight: '700' },
});
