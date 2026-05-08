import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Animated,
  Image,
} from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';

const { width, height } = Dimensions.get('window');

const OnboardingScreen = () => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [showSplash, setShowSplash] = useState(true);
  const scrollViewRef = useRef<ScrollView>(null);
  
  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;
  const billsAnim = useRef(new Animated.Value(0)).current;
  const vaultAnim = useRef(new Animated.Value(0)).current;
  const checkmarkAnim = useRef(new Animated.Value(0)).current;
  const calendarAnim = useRef(new Animated.Value(0)).current;
  const cardsAnim = useRef(new Animated.Value(0)).current;
  const shieldAnim = useRef(new Animated.Value(0)).current;
  const splashFadeAnim = useRef(new Animated.Value(0)).current;
  const splashScaleAnim = useRef(new Animated.Value(0.92)).current;
  const splashLine1Anim = useRef(new Animated.Value(0)).current;
  const splashLine2Anim = useRef(new Animated.Value(0)).current;
  const splashLine3Anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.timing(splashFadeAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(splashScaleAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ]),
      Animated.timing(splashLine1Anim, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(splashLine2Anim, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(splashLine3Anim, { toValue: 1, duration: 600, useNativeDriver: true }),
    ]).start();

    const splashTimer = setTimeout(() => {
      router.replace('/(auth)/login');
    }, 4000);

    return () => clearTimeout(splashTimer);
  }, []);

  useEffect(() => {
    if (showSplash) return;
    // Start initial animations
    Animated.sequence([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();

    // Start slide-specific animations
    if (currentSlide === 0) {
      startSlide1Animations();
    } else if (currentSlide === 1) {
      startSlide2Animations();
    } else if (currentSlide === 2) {
      startSlide3Animations();
    }
  }, [currentSlide, showSplash]);

  const startSlide1Animations = () => {
    Animated.sequence([
      Animated.timing(vaultAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(billsAnim, {
        toValue: 1,
        duration: 1200,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const startSlide2Animations = () => {
    Animated.sequence([
      Animated.timing(calendarAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(checkmarkAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const startSlide3Animations = () => {
    Animated.sequence([
      Animated.timing(shieldAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(cardsAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handleNext = () => {
    if (currentSlide < 2) {
      const nextSlide = currentSlide + 1;
      setCurrentSlide(nextSlide);
      scrollViewRef.current?.scrollTo({ x: nextSlide * width, animated: true });
    } else {
      router.replace('/(tabs)');
    }
  };

  const handleSkip = () => {
    router.replace('/(tabs)');
  };

  const renderSlide1 = () => (
    <View style={styles.slide}>
      <Animated.View style={[styles.illustrationContainer, { opacity: fadeAnim }]}>
        {/* Vault Illustration */}
        <Animated.View
          style={[
            styles.vault,
            {
              transform: [
                {
                  scale: vaultAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.8, 1],
                  }),
                },
              ],
              opacity: vaultAnim,
            },
          ]}
        >
          <LinearGradient
            colors={['#1E3A8A', '#3B82F6', '#60A5FA']}
            style={styles.vaultGradient}
          >
            <View style={styles.vaultDoor}>
              <View style={styles.vaultHandle} />
              <View style={styles.vaultLock} />
            </View>
          </LinearGradient>
          <View style={styles.vaultShadow} />
        </Animated.View>

        {/* Floating Bills */}
        <Animated.View
          style={[
            styles.billsContainer,
            {
              transform: [
                {
                  translateY: billsAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [50, 0],
                  }),
                },
              ],
              opacity: billsAnim,
            },
          ]}
        >
          {[...Array(5)].map((_, index) => (
            <Animated.View
              key={index}
              style={[
                styles.bill,
                {
                  backgroundColor: ['#FFD700', '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4'][index],
                  transform: [
                    { rotate: `${(index - 2) * 15}deg` },
                    { translateX: (index - 2) * 20 },
                    { translateY: index * -10 },
                  ],
                },
              ]}
            >
              <View style={styles.billText} />
              <View style={styles.billAmount} />
            </Animated.View>
          ))}
        </Animated.View>
      </Animated.View>

      <View style={styles.textContainer}>
        <Text style={styles.headline}>Never lose a bill.</Text>
        <Text style={styles.description}>
          Keep all your important bills and receipts safe in one secure digital vault
        </Text>
      </View>
    </View>
  );

  const renderSlide2 = () => (
    <View style={styles.slide}>
      <Animated.View style={[styles.illustrationContainer, { opacity: fadeAnim }]}>
        {/* Calendar Interface */}
        <Animated.View
          style={[
            styles.calendar,
            {
              transform: [
                {
                  scale: calendarAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.9, 1],
                  }),
                },
              ],
              opacity: calendarAnim,
            },
          ]}
        >
          <LinearGradient
            colors={['#FFFFFF', '#F8FAFC']}
            style={styles.calendarGradient}
          >
            <View style={styles.calendarHeader}>
              <Text style={styles.calendarMonth}>December 2024</Text>
            </View>
            <View style={styles.calendarGrid}>
              {[...Array(35)].map((_, index) => (
                <View key={index} style={styles.calendarDay}>
                  {index > 6 && index < 32 && (
                    <Text style={styles.dayNumber}>{index - 6}</Text>
                  )}
                  {[10, 15, 22, 28].includes(index - 6) && (
                    <Animated.View
                      style={[
                        styles.checkmark,
                        {
                          transform: [
                            {
                              scale: checkmarkAnim.interpolate({
                                inputRange: [0, 1],
                                outputRange: [0, 1],
                              }),
                            },
                          ],
                          opacity: checkmarkAnim,
                        },
                      ]}
                    >
                      <Text style={styles.checkmarkText}>✓</Text>
                    </Animated.View>
                  )}
                </View>
              ))}
            </View>
          </LinearGradient>
        </Animated.View>

        {/* Notification Icons */}
        <Animated.View
          style={[
            styles.notificationContainer,
            {
              opacity: checkmarkAnim,
            },
          ]}
        >
          <View style={styles.notification}>
            <View style={styles.notificationIcon} />
            <Text style={styles.notificationText}>Reminder set</Text>
          </View>
        </Animated.View>
      </Animated.View>

      <View style={styles.textContainer}>
        <Text style={styles.headline}>Smart reminders, zero stress.</Text>
        <Text style={styles.description}>
          Never miss important dates with intelligent notifications and calendar integration
        </Text>
      </View>
    </View>
  );

  const renderSlide3 = () => (
    <View style={styles.slide}>
      <Animated.View style={[styles.illustrationContainer, { opacity: fadeAnim }]}>
        {/* Shield Background */}
        <Animated.View
          style={[
            styles.shield,
            {
              transform: [
                {
                  scale: shieldAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.8, 1],
                  }),
                },
              ],
              opacity: shieldAnim,
            },
          ]}
        >
          <LinearGradient
            colors={['#1E3A8A', '#3B82F6', '#60A5FA']}
            style={styles.shieldGradient}
          >
            <Text style={styles.shieldIcon}>🛡️</Text>
          </LinearGradient>
        </Animated.View>

        {/* Document Cards */}
        <Animated.View
          style={[
            styles.cardsContainer,
            {
              transform: [
                {
                  scale: cardsAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.9, 1],
                  }),
                },
              ],
              opacity: cardsAnim,
            },
          ]}
        >
          {/* Passport */}
          <View style={[styles.card, styles.passport, { transform: [{ rotate: '-15deg' }] }]}>
            <Text style={styles.cardTitle}>PASSPORT</Text>
            <View style={styles.cardPhoto} />
          </View>

          {/* Driver's License */}
          <View style={[styles.card, styles.license, { transform: [{ rotate: '-5deg' }] }]}>
            <Text style={styles.cardTitle}>DRIVER LICENSE</Text>
            <View style={styles.cardPhoto} />
          </View>

          {/* Credit Card */}
          <View style={[styles.card, styles.creditCard, { transform: [{ rotate: '5deg' }] }]}>
            <View style={styles.cardChip} />
            <Text style={styles.cardNumber}>•••• •••• •••• 1234</Text>
          </View>

          {/* ID Card */}
          <View style={[styles.card, styles.idCard, { transform: [{ rotate: '15deg' }] }]}>
            <Text style={styles.cardTitle}>ID CARD</Text>
            <View style={styles.cardPhoto} />
          </View>
        </Animated.View>

        {/* Scanning Effect */}
        <Animated.View
          style={[
            styles.scanLine,
            {
              opacity: cardsAnim,
            },
          ]}
        />
      </Animated.View>

      <View style={styles.textContainer}>
        <Text style={styles.headline}>Store every document in your pocket.</Text>
        <Text style={styles.description}>
          Digitize and secure all your important documents with military-grade encryption
        </Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      {showSplash ? (
        <View style={styles.logoSplashContainer}>
          <Animated.Image
            source={require('../CMW logos/CMW-Transparent.png')}
            style={[
              styles.logoSplashImage,
              {
                opacity: splashFadeAnim,
                transform: [{ scale: splashScaleAnim }],
              },
            ]}
            resizeMode="contain"
          />
          <View style={styles.splashTextContainer}>
            <Animated.Text style={[styles.splashAnimatedText, { opacity: splashLine1Anim }]}>Never lose a bill.</Animated.Text>
            <Animated.Text style={[styles.splashAnimatedText, { opacity: splashLine2Anim }]}>Smart reminders, zero stress.</Animated.Text>
            <Animated.Text style={[styles.splashAnimatedText, { opacity: splashLine3Anim }]}>Store every document in your pocket.</Animated.Text>
          </View>
        </View>
      ) : (
      <LinearGradient
        colors={['#F8FAFC', '#FFFFFF']}
        style={styles.background}
      >
        {/* Header */}
        <View style={styles.header}>
          <Image 
            source={require('../CMW logos/CMW-Transparent.png')}
            style={{ width: 100, height: 40 }}
            resizeMode="contain"
          />
          <TouchableOpacity onPress={handleSkip}>
            <Text style={styles.skipButton}>Skip</Text>
          </TouchableOpacity>
        </View>

        {/* Slides */}
        <ScrollView
          ref={scrollViewRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={(event) => {
            const slideIndex = Math.round(event.nativeEvent.contentOffset.x / width);
            setCurrentSlide(slideIndex);
          }}
        >
          {renderSlide1()}
          {renderSlide2()}
          {renderSlide3()}
        </ScrollView>

        {/* Footer */}
        <View style={styles.footer}>
          <View style={styles.pagination}>
            {[0, 1, 2].map((index) => (
              <View
                key={index}
                style={[
                  styles.dot,
                  currentSlide === index && styles.activeDot,
                ]}
              />
            ))}
          </View>

          <TouchableOpacity style={styles.nextButton} onPress={handleNext}>
            <LinearGradient
              colors={['#272E71', '#1E3A8A']}
              style={styles.nextButtonGradient}
            >
              <Text style={styles.nextButtonText}>
                {currentSlide === 2 ? 'Get Started' : 'Next'}
              </Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </LinearGradient>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  background: {
    flex: 1,
  },
  logoSplashContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoSplashImage: {
    width: 360,
    height: 180,
  },
  splashTextContainer: {
    marginTop: 20,
    alignItems: 'center',
    gap: 8,
  },
  splashAnimatedText: {
    fontSize: 16,
    color: '#4B5563',
    fontWeight: '500',
    textAlign: 'center',
  },
  splashLogoWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  cmwLogoBox: {
    width: 120,
    height: 120,
    backgroundColor: '#1E3A8A',
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  cmwLogoText: {
    fontSize: 42,
    fontWeight: 'bold',
    color: '#FFFFFF',
    letterSpacing: 2,
  },
  cmwLogoSubText: {
    fontSize: 28,
    fontWeight: '700',
    color: '#1F2937',
    letterSpacing: 0.5,
  },
  smallLogoBox: {
    width: 48,
    height: 48,
    backgroundColor: '#1E3A8A',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallLogoText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
    letterSpacing: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 10,
  },
  logo: {
    width: 120,
    height: 40,
  },
  skipButton: {
    fontSize: 16,
    color: '#6B7280',
    fontWeight: '500',
  },
  slide: {
    width,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  illustrationContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  
  // Slide 1 - Vault and Bills
  vault: {
    width: 200,
    height: 160,
    position: 'relative',
  },
  vaultGradient: {
    width: '100%',
    height: '100%',
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  vaultDoor: {
    width: 120,
    height: 100,
    backgroundColor: '#1E40AF',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  vaultHandle: {
    width: 20,
    height: 20,
    backgroundColor: '#FFD700',
    borderRadius: 10,
    position: 'absolute',
    right: 10,
  },
  vaultLock: {
    width: 30,
    height: 30,
    backgroundColor: '#374151',
    borderRadius: 15,
  },
  vaultShadow: {
    position: 'absolute',
    bottom: -10,
    left: 10,
    right: 10,
    height: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.1)',
    borderRadius: 20,
    transform: [{ scaleX: 0.8 }],
  },
  billsContainer: {
    position: 'absolute',
    top: -50,
    left: -100,
    right: -100,
  },
  bill: {
    width: 80,
    height: 50,
    borderRadius: 8,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 5,
    justifyContent: 'space-between',
    padding: 8,
  },
  billText: {
    width: '60%',
    height: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    borderRadius: 2,
  },
  billAmount: {
    width: '40%',
    height: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 3,
    alignSelf: 'flex-end',
  },

  // Slide 2 - Calendar
  calendar: {
    width: 280,
    height: 320,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 10,
  },
  calendarGradient: {
    flex: 1,
    borderRadius: 20,
    padding: 20,
  },
  calendarHeader: {
    alignItems: 'center',
    marginBottom: 20,
  },
  calendarMonth: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  calendarDay: {
    width: '14.28%',
    height: 35,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  dayNumber: {
    fontSize: 14,
    color: '#374151',
  },
  checkmark: {
    position: 'absolute',
    width: 20,
    height: 20,
    backgroundColor: '#10B981',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 5,
  },
  checkmarkText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  notificationContainer: {
    position: 'absolute',
    top: -40,
    right: -40,
  },
  notification: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#10B981',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  notificationIcon: {
    width: 8,
    height: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 4,
    marginRight: 6,
  },
  notificationText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '500',
  },

  // Slide 3 - Documents and Shield
  shield: {
    position: 'absolute',
    width: 200,
    height: 200,
    zIndex: 1,
  },
  shieldGradient: {
    flex: 1,
    borderRadius: 100,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  shieldIcon: {
    fontSize: 60,
  },
  cardsContainer: {
    position: 'relative',
    zIndex: 2,
  },
  card: {
    width: 120,
    height: 75,
    borderRadius: 12,
    position: 'absolute',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 5,
    padding: 8,
  },
  passport: {
    backgroundColor: '#1E40AF',
    top: -60,
    left: -80,
  },
  license: {
    backgroundColor: '#DC2626',
    top: -20,
    left: -60,
  },
  creditCard: {
    backgroundColor: '#374151',
    top: 20,
    right: -60,
  },
  idCard: {
    backgroundColor: '#059669',
    top: 60,
    right: -80,
  },
  cardTitle: {
    color: '#FFFFFF',
    fontSize: 8,
    fontWeight: 'bold',
  },
  cardPhoto: {
    width: 20,
    height: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 4,
    marginTop: 4,
  },
  cardChip: {
    width: 16,
    height: 12,
    backgroundColor: '#FFD700',
    borderRadius: 2,
    marginBottom: 8,
  },
  cardNumber: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '500',
  },
  scanLine: {
    position: 'absolute',
    width: 300,
    height: 2,
    backgroundColor: '#3B82F6',
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 10,
    elevation: 5,
  },

  // Text Content
  textContainer: {
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  headline: {
    fontSize: 28,
    fontWeight: '700',
    color: '#1F2937',
    textAlign: 'center',
    marginBottom: 16,
  },
  description: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 24,
  },

  // Footer
  footer: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    alignItems: 'center',
  },
  pagination: {
    flexDirection: 'row',
    marginBottom: 30,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#D1D5DB',
    marginHorizontal: 4,
  },
  activeDot: {
    backgroundColor: '#272E71',
    width: 24,
  },
  nextButton: {
    width: '100%',
  },
  nextButtonGradient: {
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  nextButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default OnboardingScreen;