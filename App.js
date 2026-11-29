
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Image,
} from 'react-native';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  'https://vmzekabghsbecoijqetf.supabase.co',
  'sb_publishable_eJYEvyGVvEwcA7KE7_ue4g_uRioA4Yk',
  {
    auth: {
      storage: AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  }
);

function getCategoryImage(categoryName = '') {
  const name = String(categoryName).toLowerCase();

  if (name.includes('air') || name.includes('ac') || name.includes('cool'))
    return require('./assets/ac-service.jpg');

  if (name.includes('electric') || name.includes('wiring'))
    return require('./assets/electrical-service.jpg');

  if (name.includes('fan'))
    return require('./assets/fan-service.jpg');

  if (name.includes('fridge') || name.includes('refrigerator'))
    return require('./assets/fridge-repair.jpg');

  if (name.includes('clean'))
    return require('./assets/home-cleaning.jpg');

  if (name.includes('kitchen') || name.includes('appliance'))
    return require('./assets/kitchen-appliances.jpg');

  if (name.includes('microwave') || name.includes('oven'))
    return require('./assets/microwave-oven.jpg');

  if (name.includes('plumb') || name.includes('pipe'))
    return require('./assets/plumbing-service.jpg');

  if (name.includes('tv') || name.includes('television'))
    return require('./assets/tv-repair.jpg');

  if (name.includes('wash') || name.includes('laundry'))
    return require('./assets/washing-machine.jpg');

  if (name.includes('water') || name.includes('purif') || name.includes('filter'))
    return require('./assets/water-purifier.jpg');

  return require('./assets/other-services.jpg');
}

export default function App() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState('Maldives');
  const [saving, setSaving] = useState(false);

  const [categories, setCategories] = useState([]);
  const [services, setServices] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [selectedService, setSelectedService] = useState(null);

  const [address, setAddress] = useState('');
  const [bookingPhone, setBookingPhone] = useState('');
  const [bookingDate, setBookingDate] = useState('');
  const [bookingTime, setBookingTime] = useState('');
  const [bookingNotes, setBookingNotes] = useState('');
  const [bookingLoading, setBookingLoading] = useState(false);

  const [bookings, setBookings] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const [confirmation, setConfirmation] = useState(null);
  const [activeTab, setActiveTab] = useState('services');

  // AUTH SESSION
  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;

      if (error) {
        console.log('Session Error:', error.message);
      }

      setSession(data?.session || null);
      setLoading(false);
    });

    const { data: listener } =
      supabase.auth.onAuthStateChange(
        (_event, newSession) => {
          if (mounted) {
            setSession(newSession);
          }
        }
      );

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  // LOAD USER DATA
  useEffect(() => {
    if (session?.user?.id) {
      loadProfile();
      loadCatalog();
      loadBookings();
    } else {
      setBookings([]);
      setCategories([]);
      setServices([]);
      setFullName('');
      setPhone('');
      setBookingPhone('');
    }
  }, [session?.user?.id]);

  // SEND OTP
  async function sendOTP() {
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail.includes('@')) {
      Alert.alert('Error', 'Enter a valid email address.');
      return;
    }

    setSending(true);

    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: cleanEmail,
        options: {
          shouldCreateUser: true,
        },
      });

      if (error) throw error;

      setOtpSent(true);

      Alert.alert(
        'OTP Sent',
        'Check your email for the 8-digit verification code.'
      );
    } catch (error) {
      Alert.alert('Email Error', error.message);
    } finally {
      setSending(false);
    }
  }

  // VERIFY OTP
  async function verifyOTP() {
    const cleanEmail = email.trim().toLowerCase();

    if (!/^\d{8}$/.test(otp.trim())) {
      Alert.alert(
        'Invalid OTP',
        'Enter the 8-digit verification code.'
      );
      return;
    }

    setVerifying(true);

    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email: cleanEmail,
        token: otp.trim(),
        type: 'email',
      });

      if (error) throw error;

      setSession(data.session);
      setOtp('');
    } catch (error) {
      Alert.alert('Verification Error', error.message);
    } finally {
      setVerifying(false);
    }
  }

  // LOAD PROFILE
  async function loadProfile() {
    try {
      const { data, error } = await supabase.rpc(
        'get_my_profile'
      );

      if (error) throw error;

      const p = data || {};

      setFullName(p.full_name || '');
      setPhone(p.phone || '');

      const savedCountry = String(
        p.country || ''
      ).toUpperCase();

      const displayCountry =
        savedCountry === 'MV' ||
        savedCountry === 'MALDIVES'
          ? 'Maldives'
          : savedCountry === 'BD' ||
            savedCountry === 'BANGLADESH'
            ? 'Bangladesh'
            : 'Maldives';

      setCountry(displayCountry);
      setBookingPhone(p.phone || '');

    } catch (error) {
      console.log('Profile Load Error:', error.message);
    }
  }

  // SAVE PROFILE
  async function saveProfile() {
    if (!fullName.trim() || !phone.trim()) {
      Alert.alert(
        'Required',
        'Enter your name and mobile number.'
      );
      return;
    }

    setSaving(true);

    try {
      const { error } = await supabase.rpc(
        'update_my_profile',
        {
          p_full_name: fullName.trim(),
          p_phone: phone.trim(),
          p_country: country,
        }
      );

      if (error) throw error;

      setBookingPhone(phone.trim());

      Alert.alert(
        'Success',
        'Profile saved successfully.'
      );

    } catch (error) {
      Alert.alert('Profile Error', error.message);
    } finally {
      setSaving(false);
    }
  }

  // LOAD SERVICE CATALOG
  async function loadCatalog() {
    try {
      const { data, error } = await supabase
        .from('active_service_catalog')
        .select(
          'category_id,category_name,category_icon,service_id,service_name,description,price_mvr,price_bdt'
        )
        .order('category_name')
        .order('service_name');

      if (error) throw error;

      const rows = data || [];
      const map = new Map();

      rows.forEach((item) => {
        if (!map.has(item.category_id)) {
          map.set(item.category_id, {
            id: item.category_id,
            name: item.category_name,
            icon: item.category_icon,
          });
        }
      });

      setCategories(Array.from(map.values()));
      setServices(rows);

    } catch (error) {
      Alert.alert('Catalog Error', error.message);
    }
  }

  // LOAD BOOKING HISTORY
  async function loadBookings() {
    setHistoryLoading(true);

    try {
      const { data: userData, error: userError } =
        await supabase.auth.getUser();

      if (userError || !userData?.user) {
        throw new Error(
          userError?.message || 'User not found'
        );
      }

      const currentUser = userData.user;

      const { data, error } = await supabase
        .from('service_bookings')
        .select('*')
        .eq('customer_id', currentUser.id)
        .order('created_at', {
          ascending: false,
        });

      if (error) throw error;

      setBookings(data || []);

    } catch (error) {
      console.log('BOOKING ERROR:', error.message);

      Alert.alert(
        'Booking Error',
        error.message
      );
    } finally {
      setHistoryLoading(false);
    }
  }

  // CONFIRM BOOKING
  async function confirmBooking() {
    if (!selectedService) {
      Alert.alert(
        'Select Service',
        'Please select a service.'
      );
      return;
    }

    if (!address.trim() || !bookingPhone.trim()) {
      Alert.alert(
        'Required',
        'Enter address and phone number.'
      );
      return;
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(bookingDate.trim())) {
      Alert.alert(
        'Invalid Date',
        'Use YYYY-MM-DD format.'
      );
      return;
    }

    if (!/^\d{2}:\d{2}$/.test(bookingTime.trim())) {
      Alert.alert(
        'Invalid Time',
        'Use HH:MM format.'
      );
      return;
    }

    const selectedPrice =
      country === 'Maldives'
        ? selectedService.price_mvr
        : selectedService.price_bdt;

    if (selectedPrice == null) {
      Alert.alert(
        'Price Unavailable',
        'This service is not available in the selected country.'
      );
      return;
    }

    setBookingLoading(true);

    try {
      const { data, error } = await supabase.rpc(
        'create_service_booking',
        {
          p_service_id: selectedService.service_id,
          p_booking_country: country,
          p_customer_address: address.trim(),
          p_customer_phone: bookingPhone.trim(),
          p_booking_date: bookingDate.trim(),
          p_booking_time: bookingTime.trim(),
          p_booking_notes: bookingNotes.trim() || null,
        }
      );

      if (error) throw error;

      const newBooking = {
        id: data,
        service_id: selectedService.service_id,
        booking_country: country,
        currency:
          country === 'Maldives' ? 'MVR' : 'BDT',
        service_price: selectedPrice,
        booking_date: bookingDate,
        booking_time: bookingTime,
        status: 'pending',
        customer_address: address.trim(),
      };

      setConfirmation({
        ...newBooking,
        service_name: selectedService.service_name,
      });

      setSelectedService(null);
      setAddress('');
      setBookingDate('');
      setBookingTime('');
      setBookingNotes('');

      setActiveTab('confirmation');

      await loadBookings();

    } catch (error) {
      Alert.alert('Booking Error', error.message);
    } finally {
      setBookingLoading(false);
    }
  }

  // LOGOUT
  async function logout() {
    try {
      const { error } = await supabase.auth.signOut();

      if (error) throw error;

      setSession(null);
      setOtp('');
      setOtpSent(false);
      setEmail('');
      setConfirmation(null);
      setSelectedService(null);
      setSelectedCategory(null);
      setActiveTab('services');

    } catch (error) {
      Alert.alert('Logout Error', error.message);
    }
  }

  // SERVICE NAME
  function serviceName(id) {
    const item = services.find(
      (s) => s.service_id === id
    );

    return item
      ? item.service_name
      : 'Service';
  }

  // FORMAT DATE
  function formatDate(value) {
    if (!value) return '';

    return String(value).slice(0, 10);
  }

  // LOADING SCREEN
  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator
          size="large"
          color="#087F5B"
        />
        <Text style={styles.subtitle}>
          Loading Safe Appliance Care...
        </Text>
      </View>
    );
  }

  // LOGIN SCREEN
  if (!session) {
    return (
      <KeyboardAvoidingView
        style={styles.container}
        behavior={
          Platform.OS === 'ios' ? 'padding' : undefined
        }
      >
        <ScrollView
          contentContainerStyle={styles.loginContainer}
          keyboardShouldPersistTaps="handled"
        >
          <Image
            source={require('./assets/safe-appliance-care-logo.png')}
            style={styles.loginLogo}
            resizeMode="contain"
          />

          <Text style={styles.tagline}>
            Your Trusted Home Service Partner
          </Text>

          <View style={styles.card}>
            <Text style={styles.heading}>
              Email Login
            </Text>

            <Text style={styles.subtitle}>
              Receive an 8-digit verification code.
            </Text>

            <Text style={styles.label}>
              Email Address
            </Text>

            <TextInput
              style={styles.input}
              placeholder="Enter your email"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              editable={!otpSent}
            />

            {!otpSent ? (
              <TouchableOpacity
                style={[
                  styles.primaryButton,
                  sending && styles.disabledButton,
                ]}
                onPress={sendOTP}
                disabled={sending}
              >
                <Text style={styles.buttonText}>
                  {sending
                    ? 'Sending...'
                    : 'Send OTP Code'}
                </Text>
              </TouchableOpacity>
            ) : (
              <>
                <Text style={styles.label}>
                  8-Digit Verification Code
                </Text>

                <TextInput
                  style={styles.input}
                  placeholder="Enter OTP"
                  value={otp}
                  onChangeText={(v) =>
                    setOtp(
                      v.replace(/[^0-9]/g, '').slice(0, 8)
                    )
                  }
                  keyboardType="number-pad"
                  maxLength={8}
                />

                <TouchableOpacity
                  style={[
                    styles.primaryButton,
                    verifying && styles.disabledButton,
                  ]}
                  onPress={verifyOTP}
                  disabled={verifying}
                >
                  <Text style={styles.buttonText}>
                    {verifying
                      ? 'Verifying...'
                      : 'Verify & Login'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.secondaryButton}
                  onPress={() => {
                    setOtp('');
                    setOtpSent(false);
                  }}
                >
                  <Text style={styles.secondaryText}>
                    Change Email / Resend OTP
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  const visibleServices = selectedCategory
    ? services.filter(
        (s) => s.category_id === selectedCategory
      )
    : services;

  return (
    <ScrollView
      style={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      {/* HEADER */}
      <View style={styles.header}>
        <Image
          source={require('./assets/safe-appliance-care-logo.png')}
          style={styles.headerLogo}
          resizeMode="contain"
        />
        <Text style={styles.headerSubtitle}>
          Your Trusted Home Service Partner
        </Text>
      </View>

      {/* NAVIGATION */}
      <View style={styles.nav}>
        {[
          ['services', 'Services'],
          ['history', 'My Bookings'],
          ['profile', 'Profile'],
        ].map(([tab, label]) => (
          <TouchableOpacity
            key={tab}
            style={[
              styles.navButton,
              activeTab === tab && styles.navSelected,
            ]}
            onPress={() => {
              setActiveTab(tab);

              if (tab === 'history') {
                loadBookings();
              }

              if (tab === 'profile') {
                loadProfile();
              }
            }}
          >
            <Text
              style={[
                styles.navText,
                activeTab === tab && styles.navTextSelected,
              ]}
            >
              {label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* PROFILE */}
      {activeTab === 'profile' && (
        <View style={styles.card}>
          <Text style={styles.heading}>
            Customer Profile
          </Text>

          <Text style={styles.label}>
            Full Name
          </Text>

          <TextInput
            style={styles.input}
            placeholder="Full name"
            value={fullName}
            onChangeText={setFullName}
          />

          <Text style={styles.label}>
            Mobile Number
          </Text>

          <TextInput
            style={styles.input}
            placeholder="Mobile number"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
          />

          <Text style={styles.label}>
            Country
          </Text>

          <View style={styles.row}>
            {['Maldives', 'Bangladesh'].map((item) => (
              <TouchableOpacity
                key={item}
                style={[
                  styles.countryButton,
                  country === item && styles.selectedButton,
                ]}
                onPress={() => setCountry(item)}
              >
                <Text
                  style={[
                    styles.countryText,
                    country === item && styles.selectedText,
                  ]}
                >
                  {item}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity
            style={[
              styles.primaryButton,
              saving && styles.disabledButton,
            ]}
            onPress={saveProfile}
            disabled={saving}
          >
            <Text style={styles.buttonText}>
              {saving ? 'Saving...' : 'Save Profile'}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* SERVICES */}
      {activeTab === 'services' && (
        <>
          <View style={styles.section}>
            <Image
              source={require('./assets/home-banner.jpg')}
              style={styles.homeBanner}
              resizeMode="cover"
            />

            <Image
              source={require('./assets/special-offer-poster.jpg')}
              style={styles.offerPoster}
              resizeMode="cover"
            />

            <Text style={styles.heading}>
              Service Categories
            </Text>

            <Text style={styles.subtitle}>
              {categories.length} Categories • {services.length} Services
            </Text>

            <TouchableOpacity
              style={[
                styles.categoryButton,
                selectedCategory === null &&
                  styles.selectedButton,
              ]}
              onPress={() => setSelectedCategory(null)}
            >
              <Text
                style={[
                  styles.categoryText,
                  selectedCategory === null &&
                    styles.selectedText,
                ]}
              >
                All Services
              </Text>
            </TouchableOpacity>

            {categories.map((cat) => (
              <TouchableOpacity
                key={cat.id}
                style={[
                  styles.categoryButton,
                  selectedCategory === cat.id &&
                    styles.selectedButton,
                ]}
                onPress={() =>
                  setSelectedCategory(cat.id)
                }
              >
                <View style={styles.categoryRow}>
                  <Image
                    source={getCategoryImage(cat.name)}
                    style={styles.categoryImage}
                    resizeMode="cover"
                  />

                  <Text
                    style={[
                      styles.categoryText,
                      selectedCategory === cat.id &&
                        styles.selectedText,
                    ]}
                  >
                    {cat.icon || '🔧'} {cat.name}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.section}>
            <Text style={styles.heading}>
              Available Services
            </Text>

            {visibleServices.length === 0 ? (
              <Text style={styles.subtitle}>
                No services available.
              </Text>
            ) : (
              visibleServices.map((item) => (
                <View
                  key={item.service_id}
                  style={styles.serviceCard}
                >
                  <Text style={styles.serviceName}>
                    {item.service_name}
                  </Text>

                  {!!item.description && (
                    <Text style={styles.description}>
                      {item.description}
                    </Text>
                  )}

                  <Text style={styles.price}>
                    MVR {item.price_mvr ?? '—'} | BDT {item.price_bdt ?? '—'}
                  </Text>

                  <TouchableOpacity
                    style={styles.bookButton}
                    onPress={() => {
                      setSelectedService(item);
                      setBookingPhone(phone);
                      setActiveTab('booking');
                    }}
                  >
                    <Text style={styles.buttonText}>
                      Book This Service
                    </Text>
                  </TouchableOpacity>
                </View>
              ))
            )}
          </View>
        </>
      )}

      {/* BOOKING FORM */}
      {activeTab === 'booking' && selectedService && (
        <View style={styles.card}>
          <Text style={styles.heading}>
            Confirm Your Booking
          </Text>

          <Text style={styles.serviceName}>
            {selectedService.service_name}
          </Text>

          <Text style={styles.price}>
            MVR {selectedService.price_mvr ?? '—'} | BDT {selectedService.price_bdt ?? '—'}
          </Text>

          <Text style={styles.label}>
            Service Country
          </Text>

          <View style={styles.row}>
            {['Maldives', 'Bangladesh'].map((item) => (
              <TouchableOpacity
                key={item}
                style={[
                  styles.countryButton,
                  country === item && styles.selectedButton,
                ]}
                onPress={() => setCountry(item)}
              >
                <Text
                  style={[
                    styles.countryText,
                    country === item && styles.selectedText,
                  ]}
                >
                  {item}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>
            Service Address
          </Text>

          <TextInput
            style={styles.input}
            placeholder="Enter complete service address"
            value={address}
            onChangeText={setAddress}
            multiline
          />

          <Text style={styles.label}>
            Contact Number
          </Text>

          <TextInput
            style={styles.input}
            placeholder="Enter contact number"
            value={bookingPhone}
            onChangeText={setBookingPhone}
            keyboardType="phone-pad"
          />

          <Text style={styles.label}>
            Booking Date (YYYY-MM-DD)
          </Text>

          <TextInput
            style={styles.input}
            placeholder="2026-12-01"
            value={bookingDate}
            onChangeText={setBookingDate}
          />

          <Text style={styles.label}>
            Booking Time (HH:MM)
          </Text>

          <TextInput
            style={styles.input}
            placeholder="10:30"
            value={bookingTime}
            onChangeText={setBookingTime}
          />

          <Text style={styles.label}>
            Additional Notes (Optional)
          </Text>

          <TextInput
            style={[
              styles.input,
              styles.notesInput,
            ]}
            placeholder="Describe your problem or instructions"
            value={bookingNotes}
            onChangeText={setBookingNotes}
            multiline
          />

          <TouchableOpacity
            style={[
              styles.primaryButton,
              bookingLoading && styles.disabledButton,
            ]}
            onPress={confirmBooking}
            disabled={bookingLoading}
          >
            <Text style={styles.buttonText}>
              {bookingLoading
                ? 'Submitting...'
                : 'Confirm Booking'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.cancelButton}
            onPress={() => setActiveTab('services')}
          >
            <Text style={styles.cancelText}>
              Back to Services
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* BOOKING CONFIRMATION */}
      {activeTab === 'confirmation' && confirmation && (
        <View style={styles.card}>
          <Text style={styles.successTitle}>
            Booking Submitted!
          </Text>

          <Text style={styles.subtitle}>
            Your service request has been saved.
          </Text>

          <Text style={styles.label}>
            Booking ID
          </Text>

          <Text selectable style={styles.bookingId}>
            {confirmation.id}
          </Text>

          <Text style={styles.label}>
            Service
          </Text>

          <Text style={styles.detail}>
            {confirmation.service_name}
          </Text>

          <Text style={styles.label}>
            Amount
          </Text>

          <Text style={styles.detail}>
            {confirmation.currency} {confirmation.service_price ?? '—'}
          </Text>

          <Text style={styles.label}>
            Date & Time
          </Text>

          <Text style={styles.detail}>
            {formatDate(confirmation.booking_date)} • {String(confirmation.booking_time).slice(0, 5)}
          </Text>

          <Text style={styles.label}>
            Status
          </Text>

          <Text style={styles.pending}>
            PENDING
          </Text>

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => {
              setActiveTab('history');
              loadBookings();
            }}
          >
            <Text style={styles.buttonText}>
              View My Bookings
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={() => setActiveTab('services')}
          >
            <Text style={styles.secondaryText}>
              Book Another Service
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* BOOKING HISTORY */}
      {activeTab === 'history' && (
        <View style={styles.section}>
          <Text style={styles.heading}>
            My Booking History
          </Text>

          <Text style={styles.subtitle}>
            Logged in: {session.user.email}
          </Text>

          <TouchableOpacity
            style={styles.refreshButton}
            onPress={loadBookings}
            disabled={historyLoading}
          >
            <Text style={styles.refreshText}>
              {historyLoading
                ? 'Refreshing...'
                : 'Refresh Bookings'}
            </Text>
          </TouchableOpacity>

          {historyLoading ? (
            <ActivityIndicator
              size="large"
              color="#087F5B"
            />
          ) : bookings.length === 0 ? (
            <Text style={styles.subtitle}>
              No bookings found.
            </Text>
          ) : (
            bookings.map((item) => (
              <View
                key={item.id}
                style={styles.serviceCard}
              >
                <Text style={styles.serviceName}>
                  {serviceName(item.service_id)}
                </Text>

                <Text style={styles.label}>
                  Booking ID
                </Text>

                <Text
                  selectable
                  style={styles.bookingId}
                >
                  {item.id}
                </Text>

                <Text style={styles.price}>
                  {item.currency} {item.service_price}
                </Text>

                <Text style={styles.detail}>
                  Date: {formatDate(item.booking_date)}
                </Text>

                <Text style={styles.detail}>
                  Time: {String(item.booking_time || '').slice(0, 5)}
                </Text>

                <Text style={styles.detail}>
                  Country: {item.booking_country}
                </Text>

                <Text style={styles.label}>
                  Status
                </Text>

                <Text
                  style={
                    String(item.status).toLowerCase() === 'completed'
                      ? styles.completed
                      : styles.pending
                  }
                >
                  {String(item.status || '').toUpperCase()}
                </Text>
              </View>
            ))
          )}
        </View>
      )}

      {/* LOGOUT */}
      <TouchableOpacity
        style={styles.logoutButton}
        onPress={logout}
      >
        <Text style={styles.buttonText}>
          Logout
        </Text>
      </TouchableOpacity>

      {/* FOOTER */}
      <Text style={styles.footer}>
        Safe Appliance Care © 2026
      </Text>
    </ScrollView>
  );
}

// STYLES
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F4F7F6',
  },

  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F4F7F6',
  },

  loginContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
    backgroundColor: '#F4F7F6',
  },

  loginLogo: {
    width: 210,
    height: 125,
    alignSelf: 'center',
    marginBottom: 12,
  },

  headerLogo: {
    width: 190,
    height: 90,
    alignSelf: 'center',
  },

  homeBanner: {
    width: '100%',
    height: 170,
    borderRadius: 12,
    marginBottom: 14,
  },

  offerPoster: {
    width: '100%',
    height: 145,
    borderRadius: 12,
    marginBottom: 18,
  },

  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  categoryImage: {
    width: 64,
    height: 58,
    borderRadius: 8,
    backgroundColor: '#E8EFEB',
  },

  brand: {
    fontSize: 25,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#173B32',
  },

  tagline: {
    textAlign: 'center',
    color: '#66736E',
    marginTop: 5,
    marginBottom: 20,
  },

  header: {
    backgroundColor: '#087F5B',
    padding: 18,
    paddingTop: 35,
  },

  headerTitle: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
  },

  headerSubtitle: {
    color: '#E5FFF4',
    textAlign: 'center',
    marginTop: 6,
  },

  nav: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    padding: 8,
    gap: 6,
  },

  navButton: {
    flex: 1,
    padding: 11,
    borderRadius: 8,
    alignItems: 'center',
  },

  navSelected: {
    backgroundColor: '#087F5B',
  },

  navText: {
    color: '#087F5B',
    fontWeight: 'bold',
    fontSize: 12,
  },

  navTextSelected: {
    color: '#FFFFFF',
  },

  card: {
    backgroundColor: '#FFFFFF',
    margin: 15,
    padding: 18,
    borderRadius: 12,
    elevation: 2,
  },

  heading: {
    fontSize: 19,
    fontWeight: 'bold',
    color: '#173B32',
    marginBottom: 12,
  },

  subtitle: {
    color: '#718078',
    marginBottom: 12,
  },

  label: {
    fontWeight: '600',
    color: '#33443D',
    marginBottom: 6,
    marginTop: 8,
  },

  input: {
    backgroundColor: '#F3F6F5',
    borderWidth: 1,
    borderColor: '#DCE5E1',
    borderRadius: 8,
    padding: 13,
    marginBottom: 10,
    color: '#172B24',
  },

  primaryButton: {
    backgroundColor: '#087F5B',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 12,
  },

  disabledButton: {
    opacity: 0.6,
  },

  buttonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 15,
  },

  secondaryButton: {
    padding: 12,
    alignItems: 'center',
    marginTop: 8,
  },

  secondaryText: {
    color: '#087F5B',
    fontWeight: '600',
  },

  section: {
    margin: 15,
  },

  row: {
    flexDirection: 'row',
    gap: 10,
  },

  countryButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#087F5B',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },

  countryText: {
    color: '#087F5B',
    fontWeight: '600',
  },

  selectedButton: {
    backgroundColor: '#087F5B',
  },

  selectedText: {
    color: '#FFFFFF',
  },

  categoryButton: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DCE5E1',
    borderRadius: 10,
    padding: 9,
    marginBottom: 9,
  },

  categoryText: {
    color: '#173B32',
    fontWeight: '600',
  },

  serviceCard: {
    backgroundColor: '#FFFFFF',
    padding: 15,
    borderRadius: 9,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E4EBE7',
  },

  serviceName: {
    fontWeight: 'bold',
    fontSize: 16,
    color: '#173B32',
  },

  description: {
    color: '#718078',
    marginTop: 5,
  },

  price: {
    color: '#087F5B',
    fontWeight: 'bold',
    marginTop: 10,
  },

  bookButton: {
    backgroundColor: '#087F5B',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 12,
  },

  notesInput: {
    minHeight: 80,
    textAlignVertical: 'top',
  },

  cancelButton: {
    padding: 13,
    alignItems: 'center',
    marginTop: 6,
  },

  cancelText: {
    color: '#B42318',
    fontWeight: 'bold',
  },

  successTitle: {
    fontSize: 23,
    fontWeight: 'bold',
    color: '#087F5B',
    marginBottom: 8,
  },

  bookingId: {
    color: '#173B32',
    fontSize: 12,
    marginTop: 4,
  },

  detail: {
    color: '#33443D',
    marginTop: 5,
  },

  pending: {
    color: '#B7791F',
    fontWeight: 'bold',
    marginTop: 4,
  },

  completed: {
    color: '#087F5B',
    fontWeight: 'bold',
    marginTop: 4,
  },

  refreshButton: {
    padding: 12,
    backgroundColor: '#E5F4ED',
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 12,
  },

  refreshText: {
    color: '#087F5B',
    fontWeight: 'bold',
  },

  logoutButton: {
    backgroundColor: '#B42318',
    margin: 15,
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
  },

  footer: {
    textAlign: 'center',
    color: '#87928D',
    margin: 20,
  },
});
