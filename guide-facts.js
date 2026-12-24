/* Canonical values shared by PL/EN/RO, day card and printable quick sheet. */
(()=>{'use strict';
const airportHours=[0,1,5], hourly=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
const time=n=>String(Math.floor(n)).padStart(2,'0')+':'+(n%1?'30':'00');
const busGroups=[
  [[...airportHours,...hourly(7,23)],[0,4,6,...hourly(8,19),21,22,23]],
  [[...airportHours,...hourly(7,17),17.5,18,19,19.5,20],[0,4,6,...hourly(8,18),18.5,19,20,20.5]],
  [[...airportHours,...hourly(7,18),18.5,...hourly(19,23)],[0,4,6,...hourly(8,23)]]
];
const rows={Hire:[465,465],Fuel:[239,239],Lunch:[410,610],Dinner:[340,550],AirportTaxi:[133,133],CityTaxi:[74,74],Extras:[160,310],Fees:[156,156]};
const totals=[0,1].map(i=>Object.values(rows).reduce((sum,values)=>sum+values[i],0));
const facts={
 group:3, tripStart:'2027-03-12',tripEnd:'2027-03-17',timeZone:'Africa/Casablanca',
 hotel:{name:'Sables d’Or Appart Hôtel',address:'G7 Sonaba, Agadir, Maroc',area:'G7 Sonaba',phone:'+212528221200',checked:'2026-12-24',source:'https://www.sablesdorhotel.com/en/contact',point:'30.40057,-9.59562',wazeId:'ChIJr-dYmlu3sw0RrvPru7feTag'},
 flights:{out:{flight:'EZY2285',dep:'07:15',arr:'11:15'},back:{flight:'EZY2286',dep:'18:35',arr:'22:40'},status:'booking', source:'https://www.easyjet.com/en/flight-tracker'},
 airline:{bag:[45,36,20],weight:15,opens:30,closes:2,checked:'2026-12-24',bags:'https://www.easyjet.com/en/help/baggage/cabin-bags',checkin:'https://www.easyjet.com/en/help/booking-and-check-in/check-in',pass:'https://www.easyjet.com/en/help-centre/search?q=boarding+pass'},
 bus:{single:50,return:80,validDays:15,minutes:50,checked:'2026-12-24',source:'https://www.alsa.ma/fr/navette-aeroport',groups:busGroups},
 finance:{rows,mad:totals,gbp:totals.map(n=>Math.round(n/13.225)),attractions:325,cushionGbp:400,asOf:'2026-12-21',status:'estimate'},
 taxi:{mad:200,status:'estimate'},
 days:[
  {id:'arrival',start:'11:15',end:'20:30',point:'Sables d’Or Appart Hotel Agadir',route:'plandnia',groupMad:[880,1230],kind:'city'},
  {id:'north',start:'08:00',end:'18:00',point:'Taghazout, Morocco',route:'roadtrips',groupMad:[542,782],kind:'car'},
  {id:'south',start:'06:50',end:'17:40',point:'Cremavie Tiznit Morocco',route:'roadtrips',groupMad:[664,919],kind:'car'},
  {id:'east',start:'08:00',end:'18:00',point:'Hôtel Palais Salam Taroudant Morocco',route:'roadtrips',groupMad:[612,782],kind:'car'},
  {id:'city',start:'07:45',end:'20:30',point:'La Médina d’Agadir Coco Polizzi',route:'plandnia',groupMad:[1425,1870],kind:'city'},
  {id:'return',start:'14:30',end:'18:35',point:'Agadir Al Massira Airport',route:'logistyka',kind:'departure'}
 ],
 mountain:{departure:'07:45',driveHours:[5.5,6.5],km:[320,350],groupMad:[570,820],status:'option',point:'Tizi n’Test Pass Morocco',road:'https://www.marocmeteo.ma/fr/carte-de-vigilance-g%C3%A9n%C3%A9rale'}
};
const range=a=>a.join('–'), mad=a=>range(a)+' MAD';
const bag=facts.airline.bag.join(' × ');
const tokens={
 HotelSource:facts.hotel.source,HotelPointUrl:encodeURIComponent(facts.hotel.point),HotelAddress:facts.hotel.address,HotelArea:facts.hotel.area,HotelAreaUrl:encodeURIComponent(facts.hotel.area),
 HotelPoint:facts.hotel.point,FlightArrival:facts.flights.out.arr,FlightDeparture:facts.flights.back.dep,
 FlightOutboundLeave:facts.flights.out.dep,FlightReturnArrive:facts.flights.back.arr,
 BagSize:bag,BagWeight:facts.airline.weight,CheckinDays:facts.airline.opens,CheckinHours:facts.airline.closes,
 BusSingle:facts.bus.single,BusReturn:facts.bus.return,BusValidity:facts.bus.validDays,
 BusGroupSingle:facts.bus.single*facts.group,BusGroupReturn:facts.bus.return*facts.group,
 BusMinutes:facts.bus.minutes,BusSource:facts.bus.source,FinMad:mad(facts.finance.mad),FinGbp:'£'+range(facts.finance.gbp),
 Attractions:facts.finance.attractions,Cushion:'£'+facts.finance.cushionGbp,
 ...Object.fromEntries(Object.entries(facts.finance.rows).map(([key,v])=>['Fin'+key,(v[0]===v[1]?v[0]:range(v))+' MAD'])),
 ...Object.fromEntries(facts.days.flatMap(d=>[[d.id+'Hours',d.start+'–'+d.end],...(d.groupMad?[[d.id+'Mad',mad(d.groupMad)]]:[])]))
};
const fill=s=>s.replace(/@@([A-Za-z]+)@@/g,(all,key)=>Object.hasOwn(tokens,key)?tokens[key]:all);
window.MarokoFacts={facts,tokens,fill,time,range,mad};
})();
