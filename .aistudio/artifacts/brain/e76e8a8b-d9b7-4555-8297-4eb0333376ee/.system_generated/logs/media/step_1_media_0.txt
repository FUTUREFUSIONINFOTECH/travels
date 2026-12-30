import React, {useState} from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, TextInput,
  StatusBar, Alert, Share, Platform, StyleSheet
} from 'react-native';
import {StatusBar as ExpoStatusBar} from 'expo-status-bar';
import {SafeAreaProvider, SafeAreaView, useSafeAreaInsets} from 'react-native-safe-area-context';
import {Ionicons, MaterialCommunityIcons} from '@expo/vector-icons';
import {C} from './src/theme';

type Role = 'Customer' | 'Driver' | 'Admin';
type TripStatus = 'Pending' | 'Confirmed' | 'On Trip' | 'Completed';
type Booking = {
  id:string; customer:string; phone:string; from:string; to:string;
  date:string; time:string; vehicle:string; passengers:number; amount:number;
  status:TripStatus; driver:string; otp:string;
};

const seedBookings:Booking[] = [
  {id:'TG-2408',customer:'Arun Kumar',phone:'+91 98765 43210',from:'Sivakasi',to:'Madurai Airport',date:'02 Dec 2026',time:'06:30 AM',vehicle:'Innova Crysta',passengers:5,amount:2800,status:'On Trip',driver:'Ramesh',otp:'4821'},
  {id:'TG-2409',customer:'Priya S',phone:'+91 98765 12345',from:'Sivakasi',to:'Kodaikanal',date:'03 Dec 2026',time:'05:00 AM',vehicle:'Tempo Traveller',passengers:10,amount:7800,status:'Pending',driver:'Not assigned',otp:'7392'},
  {id:'TG-2410',customer:'Karthik M',phone:'+91 91234 56780',from:'Virudhunagar',to:'Trichy',date:'04 Dec 2026',time:'08:00 AM',vehicle:'Swift Dzire',passengers:3,amount:3200,status:'Confirmed',driver:'Murugan',otp:'1568'},
];

const fleet = [
  {name:'Swift Dzire',type:'Sedan',seats:'4 seats',price:'₹12/km',icon:'car-hatchback',tag:'Budget friendly',description:'Best for city and airport rides'},
  {name:'Innova Crysta',type:'SUV / MUV',seats:'7 seats',price:'₹18/km',icon:'car-estate',tag:'Most popular',description:'Extra comfort for family travel'},
  {name:'Tempo Traveller',type:'Traveller Van',seats:'12–17 seats',price:'₹25/km',icon:'van-passenger',tag:'Group favourite',description:'Spacious seating for group trips'},
  {name:'Force Urbania',type:'Premium Van',seats:'10–17 seats',price:'₹32/km',icon:'van-utility',tag:'Premium comfort',description:'Premium interiors and long trips'},
];
const money=(n:number)=>'₹'+n.toLocaleString('en-IN');
const statusMeta=(s:TripStatus)=>({
  Pending:{color:'#C77B19',bg:'#FFF3DF'},
  Confirmed:{color:'#356AE6',bg:'#EAF0FF'},
  'On Trip':{color:'#14845A',bg:'#E5F7EF'},
  Completed:{color:'#7654C7',bg:'#F0EBFF'},
}[s]);

function Surface({children,style}:any){return <View style={[styles.surface,style]}>{children}</View>}
function SectionTitle({title,action,onAction}:{title:string;action?:string;onAction?:()=>void}){
  return <View style={styles.sectionHead}><Text style={styles.sectionTitle}>{title}</Text>{action?<TouchableOpacity onPress={onAction}><Text style={styles.link}>{action}</Text></TouchableOpacity>:null}</View>;
}
function StatusPill({status}:{status:TripStatus}){
  const m=statusMeta(status); return <View style={[styles.statusPill,{backgroundColor:m.bg}]}><View style={[styles.statusDot,{backgroundColor:m.color}]}/><Text style={[styles.statusText,{color:m.color}]}>{status.toUpperCase()}</Text></View>;
}
function PrimaryButton({title,onPress,secondary=false,icon}:{title:string;onPress:()=>void;secondary?:boolean;icon?:any}){
  return <TouchableOpacity activeOpacity={0.86} onPress={onPress} style={[styles.button,secondary&&styles.buttonSecondary]}>
    {icon?<Ionicons name={icon} size={17} color={secondary?C.blue:C.white} style={{marginRight:8}}/>:null}
    <Text style={[styles.buttonText,secondary&&styles.buttonTextSecondary]}>{title}</Text>
  </TouchableOpacity>;
}
function BookingCard({booking,admin,onConfirm,onStart,onTrack}:{booking:Booking;admin?:boolean;onConfirm?:()=>void;onStart?:()=>void;onTrack?:()=>void}){
  return <Surface style={{marginBottom:12}}>
    <View style={styles.rowBetween}><View><Text style={styles.eyebrow}>BOOKING ID</Text><Text style={styles.bookingId}>{booking.id}</Text></View><StatusPill status={booking.status}/></View>
    <View style={styles.routeBlock}>
      <View style={styles.routeRail}><View style={styles.routeOrigin}/><View style={styles.routeLine}/><View style={styles.routeDestination}/></View>
      <View style={{flex:1}}>
        <Text style={styles.routePlace}>{booking.from}</Text>
        <Text style={styles.routeMeta}>{booking.date}  ·  {booking.time}</Text>
        <Text style={styles.routePlace}>{booking.to}</Text>
      </View>
      <Text style={styles.amount}>{money(booking.amount)}</Text>
    </View>
    <View style={styles.cardDivider}/>
    <View style={styles.rowBetween}>
      <View style={styles.inlineMeta}><Ionicons name="car-outline" size={15} color={C.muted}/><Text style={styles.metaText}>{booking.vehicle}</Text></View>
      <View style={styles.inlineMeta}><Ionicons name="people-outline" size={15} color={C.muted}/><Text style={styles.metaText}>{booking.passengers} guests</Text></View>
    </View>
    <Text style={[styles.metaText,{marginTop:9}]}>Driver: {booking.driver}</Text>
    {admin&&booking.status==='Pending'?<View style={{marginTop:14}}><PrimaryButton title="Confirm booking" icon="checkmark-circle-outline" onPress={onConfirm!}/></View>:null}
    {admin&&booking.status==='Confirmed'?<View style={{marginTop:14}}><PrimaryButton title="Mark trip as started" icon="navigate-outline" onPress={onStart!}/></View>:null}
    {admin&&booking.status==='On Trip'?<View style={{marginTop:14}}><PrimaryButton title="View live trip" secondary icon="map-outline" onPress={onTrack!}/></View>:null}
  </Surface>;
}

export default function App(){
  const insets = useSafeAreaInsets();
  const [role,setRole]=useState<Role>('Customer');
  const [tab,setTab]=useState('Home');
  const [bookings,setBookings]=useState(seedBookings);
  const [pickup,setPickup]=useState('Sivakasi');
  const [destination,setDestination]=useState('Madurai');
  const [date,setDate]=useState('05 Dec 2026');
  const [time,setTime]=useState('09:00 AM');
  const [passengers,setPassengers]=useState('4');
  const [tripType,setTripType]=useState<'One way'|'Round trip'>('One way');
  const [vehicle,setVehicle]=useState('Innova Crysta');
  const [requirements,setRequirements]=useState('');
  const [otp,setOtp]=useState('');
  const [familyShare,setFamilyShare]=useState(true);
  const active=bookings.find(b=>b.status==='On Trip')||bookings.find(b=>b.status==='Confirmed');

  const updateBooking=(id:string,patch:Partial<Booking>)=>setBookings(prev=>prev.map(b=>b.id===id?{...b,...patch}:b));
  const createBooking=()=>{
    if(!pickup.trim()||!destination.trim()){Alert.alert('Trip details needed','Please enter both pickup and destination.');return;}
    const amount=vehicle.includes('Traveller')||vehicle.includes('Urbania')?7800:vehicle.includes('Innova')?2800:1800;
    const b:Booking={id:'TG-'+(2411+bookings.length),customer:'You',phone:'+91 90000 00000',from:pickup,to:destination,date,time,vehicle,passengers:Math.max(1,Number(passengers)||1),amount,status:'Pending',driver:'Awaiting assignment',otp:String(Math.floor(1000+Math.random()*9000))};
    setBookings(prev=>[b,...prev]);setTab('Bookings');
    Alert.alert('Request received','Booking '+b.id+' has been sent to the TravelsGo team.');
  };
  const shareTrip=async()=>{
    const tripId=active?.id||'TG-2408';
    const link='https://travelsgo.demo/track/'+tripId;
    try{await Share.share({message:'I am travelling with TravelsGo. Follow my trip: '+link+' | Trip ID: '+tripId});}catch{}
  };
  const verifyAndStart=()=>{
    if(!active){Alert.alert('No assigned trip','There is no confirmed trip available to start.');return;}
    if(otp.trim()!==active.otp){Alert.alert('OTP not matched','Please enter the 4-digit customer OTP. Demo OTP: '+active.otp);return;}
    updateBooking(active.id,{status:'On Trip'});Alert.alert('Trip started','Demo trip status is now On Trip.');
  };
  const setRoleView=(r:Role)=>{setRole(r);setTab(r==='Customer'?'Home':r==='Driver'?'Today':'Overview');};
  const tabs=role==='Customer'?['Home','Bookings','Track','Profile']:role==='Driver'?['Today','Trip','Earnings','Profile']:['Overview','Bookings','Fleet','Drivers'];
  const navIcon=(t:string)=>({Home:'home',Bookings:'receipt',Track:'navigate',Profile:'person-circle',Today:'today',Trip:'map',Earnings:'wallet',Overview:'grid',Fleet:'car-sport',Drivers:'people'} as any)[t]||'ellipse';
  const metric=(value:string,label:string,icon:any,tint:string,bg:string)=><View style={styles.metricCard}><View style={[styles.metricIcon,{backgroundColor:bg}]}><Ionicons name={icon} size={19} color={tint}/></View><Text style={styles.metricValue}>{value}</Text><Text style={styles.metricLabel}>{label}</Text></View>;

  return <SafeAreaProvider><SafeAreaView style={styles.safe} edges={['top', 'right', 'left']}>
    <ExpoStatusBar style="dark"/><StatusBar barStyle="dark-content" backgroundColor={C.bg}/>
    <View style={styles.topBar}>
      <View style={styles.brandWrap}>
        <View style={styles.brandMark}><Ionicons name="car-sport" size={23} color="#fff"/></View>
        <View><Text style={styles.brandName}>Travels<Text style={{color:C.blue}}>Go</Text></Text><Text style={styles.brandTag}>JOURNEYS MADE SIMPLE</Text></View>
      </View>
      <TouchableOpacity style={styles.bellButton} onPress={()=>Alert.alert('Notifications','You are all caught up.')}>
        <Ionicons name="notifications-outline" size={21} color={C.ink}/><View style={styles.notificationDot}/>
      </TouchableOpacity>
    </View>

    <View style={styles.roleSwitch}>
      {(['Customer','Driver','Admin'] as Role[]).map(r=><TouchableOpacity key={r} onPress={()=>setRoleView(r)} style={[styles.roleOption,role===r&&styles.roleOptionActive]}>
        <Ionicons name={(r==='Customer'?'person-outline':r==='Driver'?'car-outline':'shield-checkmark-outline') as any} size={15} color={role===r?C.white:C.muted}/>
        <Text style={[styles.roleOptionText,role===r&&styles.roleOptionTextActive]}>{r==='Admin'?'Super Admin':r}</Text>
      </TouchableOpacity>)}
    </View>

    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
      {role==='Customer'&&tab==='Home'&&<>
        <View style={styles.hero}>
          <View style={styles.heroTop}><View style={styles.heroBadge}><View style={styles.heroBadgeDot}/><Text style={styles.heroBadgeText}>SAFE • RELIABLE • ON TIME</Text></View><Ionicons name="sparkles" color="#AFC7FF" size={19}/></View>
          <Text style={styles.heroTitle}>Your next journey{'\n'}starts here.</Text>
          <Text style={styles.heroSub}>Comfortable rides for every destination.</Text>
          <View style={styles.heroBottom}><View><Text style={styles.heroSmall}>TRAVEL YOUR WAY</Text><Text style={styles.heroStrong}>Cars · SUVs · Tempo Vans</Text></View><View style={styles.heroCar}><Ionicons name="car-sport" size={43} color="#DDE8FF"/></View></View>
        </View>

        <View style={styles.sectionHeading}><View><Text style={styles.heading}>Book a ride</Text><Text style={styles.subheading}>Tell us where you want to go.</Text></View><View style={styles.secureBadge}><Ionicons name="shield-checkmark" size={13} color={C.green}/><Text style={styles.secureText}>Secure booking</Text></View></View>
        <Surface>
          <View style={styles.locationInputRow}><View style={styles.locationIconGreen}><Ionicons name="radio-button-on" size={16} color={C.green}/></View><View style={{flex:1}}><Text style={styles.inputLabel}>PICKUP LOCATION</Text><TextInput value={pickup} onChangeText={setPickup} placeholder="Enter pickup point" placeholderTextColor="#A0A9B8" style={styles.locationInput}/></View><Ionicons name="locate-outline" size={18} color={C.muted}/></View>
          <View style={styles.inputConnector}/>
          <View style={styles.locationInputRow}><View style={styles.locationIconRed}><Ionicons name="location" size={16} color={C.red}/></View><View style={{flex:1}}><Text style={styles.inputLabel}>DROP LOCATION</Text><TextInput value={destination} onChangeText={setDestination} placeholder="Where are you going?" placeholderTextColor="#A0A9B8" style={styles.locationInput}/></View><Ionicons name="search-outline" size={18} color={C.muted}/></View>
          <View style={styles.formDivider}/>
          <View style={styles.formRow}>
            <View style={{flex:1}}><Text style={styles.inputLabel}>TRAVEL DATE</Text><View style={styles.compactInput}><Ionicons name="calendar-outline" size={16} color={C.blue}/><TextInput value={date} onChangeText={setDate} style={styles.compactText}/></View></View>
            <View style={{flex:1}}><Text style={styles.inputLabel}>PICKUP TIME</Text><View style={styles.compactInput}><Ionicons name="time-outline" size={16} color={C.blue}/><TextInput value={time} onChangeText={setTime} style={styles.compactText}/></View></View>
          </View>
          <View style={[styles.formRow,{marginTop:13}]}>
            <View style={{flex:1}}><Text style={styles.inputLabel}>PASSENGERS</Text><View style={styles.compactInput}><Ionicons name="people-outline" size={16} color={C.blue}/><TextInput value={passengers} onChangeText={setPassengers} keyboardType="number-pad" style={styles.compactText}/></View></View>
            <View style={{flex:1}}><Text style={styles.inputLabel}>TRIP TYPE</Text><View style={styles.segment}><TouchableOpacity onPress={()=>setTripType('One way')} style={[styles.segmentItem,tripType==='One way'&&styles.segmentActive]}><Text style={[styles.segmentText,tripType==='One way'&&styles.segmentTextActive]}>One way</Text></TouchableOpacity><TouchableOpacity onPress={()=>setTripType('Round trip')} style={[styles.segmentItem,tripType==='Round trip'&&styles.segmentActive]}><Text style={[styles.segmentText,tripType==='Round trip'&&styles.segmentTextActive]}>Round</Text></TouchableOpacity></View></View>
          </View>
        </Surface>

        <SectionTitle title="Choose your vehicle" action="View fleet" onAction={()=>setTab('Bookings')}/>
        {fleet.map(v=><TouchableOpacity activeOpacity={0.88} key={v.name} onPress={()=>setVehicle(v.name)}><Surface style={[styles.vehicleCard,vehicle===v.name&&styles.vehicleSelected]}>
          <View style={[styles.vehicleArt,{backgroundColor:vehicle===v.name?'#E6EEFF':'#F1F4F9'}]}><MaterialCommunityIcons name={v.icon as any} size={38} color={C.blue}/></View>
          <View style={{flex:1}}><View style={styles.vehicleTitleRow}><Text style={styles.vehicleName}>{v.name}</Text>{v.name==='Innova Crysta'?<View style={styles.popularTag}><Text style={styles.popularText}>POPULAR</Text></View>:null}</View><Text style={styles.vehicleDesc}>{v.description}</Text><View style={styles.vehicleMeta}><Text style={styles.vehicleMetaText}>{v.type}</Text><Text style={styles.metaBullet}>•</Text><Text style={styles.vehicleMetaText}>{v.seats}</Text></View></View>
          <View style={{alignItems:'flex-end',justifyContent:'space-between',alignSelf:'stretch'}}><Text style={styles.vehiclePrice}>{v.price}</Text><Ionicons name={vehicle===v.name?'radio-button-on':'radio-button-off'} size={21} color={vehicle===v.name?C.blue:'#B9C3D2'}/></View>
        </Surface></TouchableOpacity>)}
        <Text style={styles.inputLabel}>SPECIAL REQUIREMENTS</Text>
        <TextInput value={requirements} onChangeText={setRequirements} placeholder="Extra luggage, child seat, AC, stops..." placeholderTextColor="#A0A9B8" multiline style={styles.requirements}/>
        <PrimaryButton title="Continue to booking request" icon="arrow-forward" onPress={createBooking}/>
        <Text style={styles.helperText}>Our team will review your request and confirm availability.</Text>
      </>}

      {role==='Customer'&&tab==='Bookings'&&<>
        <View style={styles.pageIntro}><Text style={styles.heading}>My bookings</Text><Text style={styles.subheading}>All your trips, together in one place.</Text></View>
        <View style={styles.summaryStrip}><View><Text style={styles.summaryNumber}>{bookings.length}</Text><Text style={styles.summaryLabel}>TOTAL TRIPS</Text></View><View style={styles.summaryDivider}/><View><Text style={styles.summaryNumber}>{bookings.filter(b=>b.status==='Pending').length}</Text><Text style={styles.summaryLabel}>WAITING CONFIRMATION</Text></View></View>
        {bookings.map(b=><BookingCard key={b.id} booking={b}/>)}
      </>}

      {role==='Customer'&&tab==='Track'&&<>
        <View style={styles.pageIntro}><Text style={styles.heading}>Trip safety</Text><Text style={styles.subheading}>Share your journey with people you trust.</Text></View>
        <Surface style={{padding:0,overflow:'hidden'}}>
          <View style={styles.mapMock}><View style={styles.mapRoadOne}/><View style={styles.mapRoadTwo}/><View style={styles.mapRoadThree}/><View style={styles.mapPinStart}><Ionicons name="car" size={17} color={C.white}/></View><View style={styles.mapPinEnd}><Ionicons name="location" size={18} color={C.white}/></View><View style={styles.mapLabel}><Text style={styles.mapLabelText}>LIVE TRIP PREVIEW</Text></View></View>
          <View style={{padding:16}}><View style={styles.rowBetween}><Text style={styles.bookingId}>{active?.id||'TG-2408'}</Text><StatusPill status={active?.status||'On Trip'}/></View><Text style={styles.routePlace}>{active?.from||'Sivakasi'}  →  {active?.to||'Madurai Airport'}</Text><Text style={styles.metaText}>Driver: {active?.driver||'Ramesh'}  ·  Innova Crysta</Text></View>
        </Surface>
        <Surface><View style={styles.sectionHead}><Text style={styles.cardTitle}>Family location sharing</Text><Ionicons name="people-circle-outline" size={23} color={C.blue}/></View><Text style={styles.bodyCopy}>Share a trip link so family can follow your journey without installing the app.</Text><PrimaryButton title="Share trip link" icon="logo-whatsapp" onPress={shareTrip}/><TouchableOpacity onPress={()=>setFamilyShare(!familyShare)} style={styles.toggleRow}><Ionicons name={familyShare?'toggle':'toggle-outline'} size={31} color={familyShare?C.green:C.muted}/><View style={{flex:1}}><Text style={styles.toggleTitle}>Family sharing {familyShare?'enabled':'paused'}</Text><Text style={styles.metaText}>You control when your trip is shared.</Text></View></TouchableOpacity></Surface>
        <Surface><Text style={styles.cardTitle}>Safety tools</Text><View style={styles.safetyRow}><Ionicons name="call-outline" size={18} color={C.blue}/><Text style={styles.safetyText}>Emergency contact</Text><Text style={styles.link}>Set up</Text></View><View style={styles.safetyRow}><Ionicons name="shield-checkmark-outline" size={18} color={C.blue}/><Text style={styles.safetyText}>Trip sharing privacy</Text><Text style={styles.link}>Details</Text></View></Surface>
      </>}

      {role==='Customer'&&tab==='Profile'&&<>
        <View style={styles.pageIntro}><Text style={styles.heading}>Your profile</Text><Text style={styles.subheading}>Personal details and preferences.</Text></View>
        <Surface><View style={styles.profileRow}><View style={styles.avatar}><Ionicons name="person" size={27} color={C.blue}/></View><View><Text style={styles.cardTitle}>Guest Traveller</Text><Text style={styles.metaText}>+91 90000 00000 · Demo account</Text></View></View></Surface>
        {['Personal information','Saved places','Payment preferences','Help & support','Terms and privacy'].map((x,i)=><Surface key={x} style={styles.menuRow}><View style={styles.menuIcon}><Ionicons name={(['person-outline','bookmark-outline','card-outline','help-circle-outline','document-text-outline'] as any[])[i]} size={18} color={C.blue}/></View><Text style={styles.menuText}>{x}</Text><Ionicons name="chevron-forward" size={17} color={C.muted}/></Surface>)}
      </>}

      {role==='Driver'&&tab==='Today'&&<>
        <View style={styles.pageIntro}><Text style={styles.heading}>Good morning, Ramesh</Text><Text style={styles.subheading}>Ready for a safe and smooth day?</Text></View>
        <View style={styles.driverHero}><Text style={styles.heroSmall}>TODAY'S EARNINGS</Text><Text style={styles.driverEarnings}>₹3,450</Text><Text style={styles.driverHeroSub}>3 trips completed  ·  126 km travelled</Text></View>
        <SectionTitle title="Your assigned trips"/>
        {bookings.filter(b=>b.driver==='Ramesh'||b.status==='On Trip'||b.status==='Confirmed').map(b=><BookingCard key={b.id} booking={b}/>)}
      </>}

      {role==='Driver'&&tab==='Trip'&&<>
        <View style={styles.pageIntro}><Text style={styles.heading}>Start your trip</Text><Text style={styles.subheading}>Verify the passenger PIN before departure.</Text></View>
        <Surface><View style={styles.otpIcon}><Ionicons name="lock-closed" size={24} color={C.blue}/></View><Text style={[styles.cardTitle,{textAlign:'center',fontSize:19,marginTop:12}]}>Customer verification</Text><Text style={[styles.bodyCopy,{textAlign:'center'}]}>Ask the customer for the 4-digit trip OTP.</Text><TextInput value={otp} onChangeText={setOtp} keyboardType="number-pad" maxLength={4} placeholder="•  •  •  •" placeholderTextColor="#A0A9B8" style={styles.otpInput}/><PrimaryButton title="Verify & start trip" icon="key-outline" onPress={verifyAndStart}/><Text style={styles.helperText}>Demo OTP for active booking: {active?.otp||'4821'}</Text></Surface>
        <Surface><Text style={styles.cardTitle}>Pre-trip safety checklist</Text>{['Confirm passenger identity','Check vehicle condition','Enable trip location sharing','Keep emergency contact available'].map(t=><View key={t} style={styles.checkRow}><Ionicons name="checkmark-circle" size={18} color={C.green}/><Text style={styles.safetyText}>{t}</Text></View>)}</Surface>
      </>}

      {role==='Driver'&&tab==='Earnings'&&<>
        <View style={styles.pageIntro}><Text style={styles.heading}>Earnings</Text><Text style={styles.subheading}>A quick look at your driving activity.</Text></View>
        <Surface><Text style={styles.eyebrow}>THIS MONTH</Text><Text style={styles.bigAmount}>₹42,850</Text><Text style={styles.positiveText}>↗ 12.8% compared with last month</Text></Surface>
        <View style={styles.metricGrid}>{metric('28','Trips','car-outline',C.blue,'#EAF0FF')}{metric('1,240 km','Distance','navigate-outline',C.green,'#E5F7EF')}</View>
      </>}

      {role==='Driver'&&tab==='Profile'&&<>
        <View style={styles.pageIntro}><Text style={styles.heading}>Driver profile</Text><Text style={styles.subheading}>Your account and assigned vehicle.</Text></View>
        <Surface><View style={styles.profileRow}><View style={styles.avatar}><Ionicons name="person" size={27} color={C.blue}/></View><View style={{flex:1}}><Text style={styles.cardTitle}>Ramesh Kumar</Text><Text style={styles.metaText}>TN 67 AB 1234 · Innova Crysta</Text></View><View style={styles.verified}><Ionicons name="checkmark-circle" size={14} color={C.green}/><Text style={styles.verifiedText}>Verified</Text></View></View></Surface>
      </>}

      {role==='Admin'&&tab==='Overview'&&<>
        <View style={styles.pageIntro}><Text style={styles.heading}>Good morning, Admin</Text><Text style={styles.subheading}>Here is your fleet activity at a glance.</Text></View>
        <View style={styles.adminBanner}><View><Text style={styles.adminBannerLabel}>FLEET OPERATIONS</Text><Text style={styles.adminBannerTitle}>TravelsGo Control</Text><Text style={styles.adminBannerSub}>Tuesday · 02 Dec 2026</Text></View><View style={styles.adminBannerIcon}><Ionicons name="speedometer-outline" size={30} color="#fff"/></View></View>
        <View style={styles.metricGrid}>
          {metric(String(bookings.length),'Total bookings','receipt-outline',C.blue,'#EAF0FF')}
          {metric(String(bookings.filter(b=>b.status==='Pending').length),'Pending','time-outline',C.orange,'#FFF3DF')}
          {metric(String(bookings.filter(b=>b.status==='On Trip').length),'On trip','navigate-outline',C.green,'#E5F7EF')}
          {metric(String(bookings.filter(b=>b.status==='Completed').length),'Completed','checkmark-done-outline',C.purple,'#F0EBFF')}
        </View>
        <Surface><View style={styles.rowBetween}><Text style={styles.cardTitle}>Fleet location overview</Text><View style={styles.liveBadge}><View style={styles.liveDot}/><Text style={styles.liveText}>DEMO LIVE</Text></View></View><View style={styles.adminMap}><View style={styles.mapRoadOne}/><View style={styles.mapRoadTwo}/><View style={styles.mapRoadThree}/><View style={styles.adminCarOne}><Ionicons name="car" size={16} color={C.white}/></View><View style={styles.adminCarTwo}><Ionicons name="car" size={16} color={C.white}/></View><Text style={styles.adminMapCaption}>SIVAKASI  ·  MADURAI  ·  VIRUDHUNAGAR</Text></View><Text style={styles.metaText}>Map markers are illustrative demo locations, not live GPS.</Text></Surface>
        <SectionTitle title="Recent booking requests" action="Manage all" onAction={()=>setTab('Bookings')}/>
        {bookings.slice(0,2).map(b=><BookingCard key={b.id} booking={b} admin onConfirm={()=>{updateBooking(b.id,{status:'Confirmed',driver:'Ramesh'});Alert.alert('Booking confirmed','Driver Ramesh assigned in demo.');}} onStart={()=>updateBooking(b.id,{status:'On Trip'})} onTrack={()=>Alert.alert('Trip tracking',b.from+' → '+b.to+' · Demo location only.')}/>)}
      </>}

      {role==='Admin'&&tab==='Bookings'&&<>
        <View style={styles.pageIntro}><Text style={styles.heading}>Booking management</Text><Text style={styles.subheading}>Review requests and manage trip assignments.</Text></View>
        <View style={styles.summaryStrip}><View><Text style={styles.summaryNumber}>{bookings.length}</Text><Text style={styles.summaryLabel}>ALL REQUESTS</Text></View><View style={styles.summaryDivider}/><View><Text style={styles.summaryNumber}>{bookings.filter(b=>b.status==='Pending').length}</Text><Text style={styles.summaryLabel}>NEED ACTION</Text></View></View>
        {bookings.map(b=><BookingCard key={b.id} booking={b} admin onConfirm={()=>{updateBooking(b.id,{status:'Confirmed',driver:'Ramesh'});Alert.alert('Booking confirmed','Driver Ramesh assigned in demo.');}} onStart={()=>updateBooking(b.id,{status:'On Trip'})} onTrack={()=>Alert.alert('Trip tracking',b.from+' → '+b.to+' · Demo location only.')}/>)}
      </>}

      {role==='Admin'&&tab==='Fleet'&&<>
        <View style={styles.pageIntro}><Text style={styles.heading}>Fleet management</Text><Text style={styles.subheading}>Vehicles registered with your travels company.</Text></View>
        {fleet.map((v,i)=><Surface key={v.name}><View style={styles.fleetRow}><View style={styles.vehicleArt}><MaterialCommunityIcons name={v.icon as any} size={35} color={C.blue}/></View><View style={{flex:1}}><Text style={styles.vehicleName}>{v.name}</Text><Text style={styles.vehicleDesc}>{v.type} · {v.seats}</Text><Text style={styles.vehicleMetaText}>{v.price}</Text></View><View style={[styles.availability,{backgroundColor:i===1?'#FFF3DF':'#E5F7EF'}]}><Text style={{color:i===1?'#C77B19':'#14845A',fontSize:10,fontWeight:'900'}}>{i===1?'ON TRIP':'AVAILABLE'}</Text></View></View></Surface>)}
      </>}

      {role==='Admin'&&tab==='Drivers'&&<>
        <View style={styles.pageIntro}><Text style={styles.heading}>Driver management</Text><Text style={styles.subheading}>Driver availability and assigned vehicles.</Text></View>
        {['Ramesh Kumar','Murugan P','Suresh Raj'].map((d,i)=><Surface key={d}><View style={styles.profileRow}><View style={styles.avatar}><Ionicons name="person" size={24} color={C.blue}/></View><View style={{flex:1}}><Text style={styles.cardTitle}>{d}</Text><Text style={styles.metaText}>TN 67 AB 1234 · {i===0?'Innova Crysta':'Sedan'}</Text></View><View style={[styles.availability,{backgroundColor:i===1?'#FFF3DF':'#E5F7EF'}]}><Text style={{color:i===1?'#C77B19':'#14845A',fontSize:10,fontWeight:'900'}}>{i===1?'ON TRIP':'AVAILABLE'}</Text></View></View></Surface>)}
      </>}
    </ScrollView>

    <View style={[styles.bottomNav, {paddingBottom: insets.bottom + 8}]}>
      {tabs.map(t=><TouchableOpacity key={t} onPress={()=>setTab(t)} style={styles.navItem}>
        <View style={[styles.navIconWrap,tab===t&&styles.navIconActive]}><Ionicons name={navIcon(t) as any} size={20} color={tab===t?C.blue:C.muted}/></View>
        <Text style={[styles.navLabel,tab===t&&styles.navLabelActive]}>{t}</Text>
      </TouchableOpacity>)}
    </View>
  </SafeAreaView></SafeAreaProvider>;
}

const styles=StyleSheet.create({
  safe:{flex:1,backgroundColor:C.bg},
  topBar:{paddingHorizontal:19,paddingTop:8,paddingBottom:12,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  brandWrap:{flexDirection:'row',alignItems:'center'},
  brandMark:{width:43,height:43,borderRadius:15,backgroundColor:C.blue,alignItems:'center',justifyContent:'center',marginRight:10,shadowColor:C.blue,shadowOpacity:.2,shadowRadius:9,shadowOffset:{width:0,height:4},elevation:3},
  brandName:{fontSize:20,fontWeight:'900',color:C.ink,letterSpacing:-.5},
  brandTag:{fontSize:9,color:C.muted,fontWeight:'800',letterSpacing:1.1,marginTop:2},
  bellButton:{width:42,height:42,borderRadius:14,backgroundColor:C.white,alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:'#EDF0F5'},
  notificationDot:{position:'absolute',right:10,top:9,width:7,height:7,borderRadius:4,backgroundColor:C.red},
  roleSwitch:{flexDirection:'row',marginHorizontal:18,marginBottom:10,padding:4,borderRadius:16,backgroundColor:'#E9EDF4'},
  roleOption:{flex:1,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:6,paddingVertical:10,borderRadius:12},
  roleOptionActive:{backgroundColor:C.navy,shadowColor:C.navy,shadowOpacity:.16,shadowRadius:6,elevation:2},
  roleOptionText:{fontSize:11,fontWeight:'800',color:C.muted},
  roleOptionTextActive:{color:C.white},
  content:{paddingHorizontal:18,paddingTop:5,paddingBottom:115},
  hero:{backgroundColor:C.navy,borderRadius:25,padding:20,marginBottom:23,overflow:'hidden'},
  heroTop:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  heroBadge:{flexDirection:'row',alignItems:'center',backgroundColor:'#263A5D',paddingHorizontal:10,paddingVertical:7,borderRadius:20},
  heroBadgeDot:{width:6,height:6,borderRadius:3,backgroundColor:'#54D69A',marginRight:7},
  heroBadgeText:{fontSize:9,color:'#D6E2FA',fontWeight:'900',letterSpacing:.8},
  heroTitle:{fontSize:29,lineHeight:35,color:C.white,fontWeight:'900',letterSpacing:-.7,marginTop:18},
  heroSub:{fontSize:12,color:'#C4D0E4',marginTop:8},
  heroBottom:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginTop:17},
  heroSmall:{fontSize:9,color:'#AFC1E0',fontWeight:'900',letterSpacing:1},
  heroStrong:{fontSize:12,color:C.white,fontWeight:'800',marginTop:4},
  heroCar:{width:65,height:55,borderRadius:18,backgroundColor:'#2A426B',alignItems:'center',justifyContent:'center'},
  sectionHeading:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:13},
  heading:{fontSize:24,fontWeight:'900',color:C.ink,letterSpacing:-.5},
  subheading:{fontSize:12,color:C.muted,marginTop:4},
  secureBadge:{flexDirection:'row',alignItems:'center',gap:4,backgroundColor:'#E5F7EF',paddingHorizontal:9,paddingVertical:7,borderRadius:20},
  secureText:{fontSize:9,color:C.green,fontWeight:'900'},
  surface:{backgroundColor:C.white,borderRadius:20,padding:16,marginBottom:13,borderWidth:1,borderColor:'#EDF0F5',shadowColor:'#1B2C49',shadowOpacity:.035,shadowRadius:12,shadowOffset:{width:0,height:4},elevation:1},
  locationInputRow:{flexDirection:'row',alignItems:'center',gap:11},
  locationIconGreen:{width:34,height:34,borderRadius:12,backgroundColor:'#E5F7EF',alignItems:'center',justifyContent:'center'},
  locationIconRed:{width:34,height:34,borderRadius:12,backgroundColor:'#FFF0F0',alignItems:'center',justifyContent:'center'},
  inputLabel:{fontSize:9,color:C.muted,fontWeight:'900',letterSpacing:.9,marginBottom:4},
  locationInput:{paddingVertical:2,paddingHorizontal:0,fontSize:14,fontWeight:'800',color:C.ink},
  inputConnector:{height:14,borderLeftWidth:1,borderStyle:'dashed',borderColor:'#C8D1DF',marginLeft:17,marginVertical:3},
  formDivider:{height:1,backgroundColor:C.line,marginVertical:15},
  formRow:{flexDirection:'row',gap:12},
  compactInput:{flexDirection:'row',alignItems:'center',gap:7,backgroundColor:'#F6F8FB',borderRadius:12,paddingHorizontal:10,marginTop:4,minHeight:43},
  compactText:{flex:1,paddingVertical:8,fontSize:12,fontWeight:'700',color:C.ink},
  segment:{flexDirection:'row',backgroundColor:'#F1F4F8',borderRadius:12,padding:3,marginTop:4,minHeight:43},
  segmentItem:{flex:1,alignItems:'center',justifyContent:'center',borderRadius:9},
  segmentActive:{backgroundColor:C.white,shadowColor:'#24334A',shadowOpacity:.08,shadowRadius:4,elevation:1},
  segmentText:{fontSize:10,fontWeight:'800',color:C.muted},
  segmentTextActive:{color:C.blue},
  sectionHead:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginTop:7,marginBottom:12},
  sectionTitle:{fontSize:17,fontWeight:'900',color:C.ink,letterSpacing:-.2},
  link:{fontSize:11,fontWeight:'900',color:C.blue},
  vehicleCard:{flexDirection:'row',alignItems:'center',gap:12,padding:13,marginBottom:10,borderColor:'#EDF0F5'},
  vehicleSelected:{borderColor:C.blue,borderWidth:1.6,backgroundColor:'#FBFCFF'},
  vehicleArt:{width:62,height:58,borderRadius:16,alignItems:'center',justifyContent:'center',backgroundColor:'#F1F4F9'},
  vehicleTitleRow:{flexDirection:'row',alignItems:'center',gap:7,flexWrap:'wrap'},
  vehicleName:{fontSize:13,fontWeight:'900',color:C.ink},
  vehicleDesc:{fontSize:10,color:C.muted,marginTop:4},
  vehicleMeta:{flexDirection:'row',alignItems:'center',gap:6,marginTop:6},
  vehicleMetaText:{fontSize:10,color:C.muted,fontWeight:'700'},
  metaBullet:{fontSize:10,color:'#AAB4C3'},
  vehiclePrice:{fontSize:12,fontWeight:'900',color:C.ink,marginTop:2},
  popularTag:{backgroundColor:'#EAF0FF',paddingHorizontal:6,paddingVertical:3,borderRadius:6},
  popularText:{fontSize:8,color:C.blue,fontWeight:'900',letterSpacing:.4},
  requirements:{backgroundColor:C.white,borderRadius:14,borderWidth:1,borderColor:'#EDF0F5',padding:13,minHeight:74,textAlignVertical:'top',color:C.ink,fontSize:12,marginTop:7,marginBottom:13},
  button:{height:49,backgroundColor:C.blue,borderRadius:15,alignItems:'center',justifyContent:'center',flexDirection:'row',shadowColor:C.blue,shadowOpacity:.18,shadowRadius:8,shadowOffset:{width:0,height:4},elevation:2},
  buttonSecondary:{backgroundColor:'#EAF0FF',shadowOpacity:0,elevation:0},
  buttonText:{fontSize:13,fontWeight:'900',color:C.white},
  buttonTextSecondary:{color:C.blue},
  helperText:{fontSize:10,color:C.muted,textAlign:'center',marginTop:9},
  pageIntro:{marginTop:7,marginBottom:17},
  summaryStrip:{backgroundColor:'#EAF0FF',borderRadius:17,padding:15,flexDirection:'row',alignItems:'center',gap:22,marginBottom:14},
  summaryNumber:{fontSize:22,fontWeight:'900',color:C.navy},
  summaryLabel:{fontSize:8,color:C.muted,fontWeight:'900',letterSpacing:.7,marginTop:2},
  summaryDivider:{width:1,height:34,backgroundColor:'#CCD8EF'},
  statusPill:{flexDirection:'row',alignItems:'center',gap:5,paddingHorizontal:9,paddingVertical:6,borderRadius:20},
  statusDot:{width:6,height:6,borderRadius:3},
  statusText:{fontSize:8,fontWeight:'900',letterSpacing:.4},
  rowBetween:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  eyebrow:{fontSize:8,color:C.muted,fontWeight:'900',letterSpacing:1},
  bookingId:{fontSize:14,fontWeight:'900',color:C.ink,marginTop:3},
  routeBlock:{flexDirection:'row',alignItems:'center',marginTop:16},
  routeRail:{alignItems:'center',marginRight:12},
  routeOrigin:{width:9,height:9,borderRadius:5,backgroundColor:C.green},
  routeLine:{height:26,width:1,borderLeftWidth:1,borderStyle:'dashed',borderColor:'#AEB9C9'},
  routeDestination:{width:9,height:9,borderRadius:2,backgroundColor:C.red},
  routePlace:{fontSize:13,fontWeight:'900',color:C.ink},
  routeMeta:{fontSize:10,color:C.muted,marginVertical:5},
  amount:{fontSize:14,fontWeight:'900',color:C.ink,marginLeft:8},
  cardDivider:{height:1,backgroundColor:C.line,marginVertical:13},
  inlineMeta:{flexDirection:'row',alignItems:'center',gap:5},
  metaText:{fontSize:10,color:C.muted,fontWeight:'600'},
  bodyCopy:{fontSize:12,color:C.muted,lineHeight:18,marginVertical:9},
  mapMock:{height:215,backgroundColor:'#E7EEF5',overflow:'hidden',position:'relative'},
  mapRoadOne:{position:'absolute',width:'130%',height:18,backgroundColor:'#fff',top:82,left:-25,transform:[{rotate:'-18deg'}]},
  mapRoadTwo:{position:'absolute',width:'130%',height:13,backgroundColor:'#fff',top:145,left:-25,transform:[{rotate:'24deg'}]},
  mapRoadThree:{position:'absolute',width:12,height:'140%',backgroundColor:'#fff',left:'57%',top:-20,transform:[{rotate:'18deg'}]},
  mapPinStart:{position:'absolute',top:57,left:'24%',width:34,height:34,borderRadius:12,backgroundColor:C.blue,alignItems:'center',justifyContent:'center',borderWidth:3,borderColor:'#fff'},
  mapPinEnd:{position:'absolute',right:'20%',bottom:45,width:34,height:34,borderRadius:12,backgroundColor:C.red,alignItems:'center',justifyContent:'center',borderWidth:3,borderColor:'#fff'},
  mapLabel:{position:'absolute',top:13,left:13,backgroundColor:'#fff',paddingHorizontal:9,paddingVertical:6,borderRadius:8},
  mapLabelText:{fontSize:8,color:C.blue,fontWeight:'900',letterSpacing:.7},
  toggleRow:{flexDirection:'row',alignItems:'center',gap:10,marginTop:16},
  toggleTitle:{fontSize:12,color:C.ink,fontWeight:'900'},
  safetyRow:{flexDirection:'row',alignItems:'center',gap:10,marginTop:15},
  safetyText:{fontSize:12,color:C.ink,fontWeight:'700',flex:1},
  profileRow:{flexDirection:'row',alignItems:'center',gap:12},
  avatar:{width:52,height:52,borderRadius:18,backgroundColor:'#EAF0FF',alignItems:'center',justifyContent:'center'},
  cardTitle:{fontSize:14,fontWeight:'900',color:C.ink},
  menuRow:{flexDirection:'row',alignItems:'center',gap:11,paddingVertical:13},
  menuIcon:{width:34,height:34,borderRadius:11,backgroundColor:'#EAF0FF',alignItems:'center',justifyContent:'center'},
  menuText:{flex:1,fontSize:12,fontWeight:'800',color:C.ink},
  driverHero:{backgroundColor:C.navy,borderRadius:21,padding:20,marginBottom:17},
  driverEarnings:{fontSize:32,fontWeight:'900',color:C.white,marginTop:6},
  driverHeroSub:{fontSize:11,color:'#C3D0E5',marginTop:5},
  otpIcon:{width:56,height:56,borderRadius:18,backgroundColor:'#EAF0FF',alignItems:'center',justifyContent:'center',alignSelf:'center'},
  otpInput:{borderWidth:1,borderColor:'#DCE4F0',backgroundColor:'#F8FAFD',borderRadius:15,textAlign:'center',fontSize:25,letterSpacing:10,fontWeight:'900',color:C.ink,marginVertical:18,padding:13},
  checkRow:{flexDirection:'row',alignItems:'center',gap:9,marginTop:13},
  bigAmount:{fontSize:31,fontWeight:'900',color:C.ink,marginTop:7},
  positiveText:{fontSize:11,color:C.green,fontWeight:'800',marginTop:6},
  metricGrid:{flexDirection:'row',flexWrap:'wrap',gap:10,marginBottom:12},
  metricCard:{width:'48%',flexGrow:1,backgroundColor:C.white,borderRadius:17,padding:14,borderWidth:1,borderColor:'#EDF0F5'},
  metricIcon:{width:34,height:34,borderRadius:11,alignItems:'center',justifyContent:'center',marginBottom:10},
  metricValue:{fontSize:22,fontWeight:'900',color:C.ink},
  metricLabel:{fontSize:10,color:C.muted,fontWeight:'700',marginTop:3},
  adminBanner:{backgroundColor:C.navy,borderRadius:20,padding:18,marginBottom:13,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  adminBannerLabel:{fontSize:9,color:'#AFC1E0',fontWeight:'900',letterSpacing:1},
  adminBannerTitle:{fontSize:20,color:C.white,fontWeight:'900',marginTop:5},
  adminBannerSub:{fontSize:10,color:'#C3D0E5',marginTop:5},
  adminBannerIcon:{width:55,height:55,borderRadius:17,backgroundColor:'#2B4268',alignItems:'center',justifyContent:'center'},
  liveBadge:{flexDirection:'row',alignItems:'center',gap:5,backgroundColor:'#E5F7EF',paddingHorizontal:8,paddingVertical:5,borderRadius:20},
  liveDot:{width:6,height:6,borderRadius:3,backgroundColor:C.green},
  liveText:{fontSize:8,color:C.green,fontWeight:'900'},
  adminMap:{height:160,backgroundColor:'#E7EEF5',borderRadius:14,overflow:'hidden',position:'relative',marginVertical:12},
  adminCarOne:{position:'absolute',top:42,left:'25%',width:30,height:30,borderRadius:11,backgroundColor:C.blue,alignItems:'center',justifyContent:'center',borderWidth:2,borderColor:'#fff'},
  adminCarTwo:{position:'absolute',bottom:35,right:'22%',width:30,height:30,borderRadius:11,backgroundColor:C.green,alignItems:'center',justifyContent:'center',borderWidth:2,borderColor:'#fff'},
  adminMapCaption:{position:'absolute',bottom:8,alignSelf:'center',fontSize:8,color:'#6F7D91',fontWeight:'900',letterSpacing:.6},
  fleetRow:{flexDirection:'row',alignItems:'center',gap:12},
  availability:{paddingHorizontal:8,paddingVertical:6,borderRadius:8},
  verified:{flexDirection:'row',alignItems:'center',gap:4,backgroundColor:'#E5F7EF',paddingHorizontal:8,paddingVertical:6,borderRadius:9},
  verifiedText:{fontSize:9,color:C.green,fontWeight:'900'},
  bottomNav:{position:'absolute',left:0,right:0,bottom:0,backgroundColor:C.white,borderTopWidth:1,borderColor:'#E9EDF3',paddingTop:8,flexDirection:'row',justifyContent:'space-around'},
  navItem:{alignItems:'center',justifyContent:'center',minWidth:62},
  navIconWrap:{width:37,height:29,alignItems:'center',justifyContent:'center',borderRadius:12},
  navIconActive:{backgroundColor:'#EAF0FF'},
  navLabel:{fontSize:9,color:C.muted,fontWeight:'700',marginTop:3},
  navLabelActive:{color:C.blue,fontWeight:'900'},
});
