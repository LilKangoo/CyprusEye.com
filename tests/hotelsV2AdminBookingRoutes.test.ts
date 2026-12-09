import fs from 'node:fs';
import vm from 'node:vm';

const V2 = '9b6d99a0-923a-4fbc-be54-c066e856e6ca';
const LEGACY = '11111111-1111-4111-8111-111111111111';
const BOOKING = '22222222-2222-4222-8222-222222222222';
const FOREIGN = '33333333-3333-4333-8333-333333333333';
const source = fs.readFileSync('admin/admin.js','utf8');
const start = source.indexOf('// Keep legacy booking mutations outside');
const end = source.indexOf('// Expose for inline handlers',start);
if(start<0||end<=start) throw new Error('Missing Hotels booking routing source');
const segment = source.slice(start,end);

function harness(options:{bookingHotel?:string, directory?:any[], listRows?:any[], directoryFails?:boolean}={}) {
  const calls:any[]=[];
  const elements:Record<string,any>={};
  const getElementById=(id:string)=>elements[id] ||= {hidden:false,innerHTML:'',textContent:'',querySelectorAll:()=>[]};
  const directory=options.directory ?? [{id:V2,architecture_version:'rooms_v2',name_i18n:{en:'7 Kamares'},is_published:true},{id:LEGACY,architecture_version:'legacy',slug:'legacy'}];
  const booking={id:BOOKING,hotel_id:options.bookingHotel ?? V2};
  const client={from:(table:string)=>{
    calls.push(['from',table]);
    const q:any={
      select:(columns:string)=>{calls.push(['select',columns]);return q;},
      eq:(key:string,value:string)=>{calls.push(['eq',key,value]);return q;},
      in:(key:string,values:string[])=>{calls.push(['in',key,Array.from(values)]);return q;},
      order:()=>q,limit:async()=>({data:options.listRows??[],error:null}),
      maybeSingle:async()=>({data:booking,error:null}),single:async()=>({data:booking,error:null}),
      update:()=>{calls.push(['MUTATION','update']);throw new Error('Forbidden test write');},
      delete:()=>{calls.push(['MUTATION','delete']);throw new Error('Forbidden test write');},
    };return q;
  }};
  const context:any={
    console:{error:()=>{}},
    document:{getElementById,querySelectorAll:()=>[]},
    adminState:{currentView:'hotels',isAdmin:true},
    ensureSupabase:()=>client,
    showToast:(message:string)=>calls.push(['toast',message]),
    escapeHtml:String,adminErrorDetails:()=> 'Unavailable',
    switchView:(view:string)=>calls.push(['switch',view]),
    confirm:()=>{calls.push(['confirm']);return false;},
    prompt:()=>{calls.push(['prompt']);return '';},
    HotelsV2WorkspaceRepository:{listProperties:async()=>{
      calls.push(['directory']);if(options.directoryFails)throw new Error('Unavailable');
      return directory;
    }},
    HotelsV2Workspace:{openWorkspace:async(id:string,opts:any)=>{calls.push(['workspace',id,opts.tab]);return true;}},
  };
  context.window=context;
  vm.runInNewContext(segment,context);
  return {context,calls,elements};
}

describe('Hotels Admin booking routing',()=>{
  test('global bookings reads only exact Legacy IDs and exposes V2 workspace routes',async()=>{
    const {context,calls,elements}=harness();
    await context.loadHotelBookingsData();
    expect(calls).toContainEqual(['in','hotel_id',[LEGACY]]);
    expect(elements.hotelV2BookingsDirectory.innerHTML).toContain('7 Kamares');
    expect(elements.hotelV2BookingsDirectory.innerHTML).toContain('data-hotel-v2-route-tab="bookings"');
    expect(elements.hotelV2BookingsDirectory.innerHTML).toContain('data-hotel-v2-route-tab="payments"');
    expect(elements.hotelLegacyBookingsPanel.hidden).toBe(false);
  });
  test('directory failure never falls back to a raw unscoped booking list',async()=>{
    const {context,calls,elements}=harness({directoryFails:true});
    await context.loadHotelBookingsData();
    expect(calls.some(c=>c[0]==='from')).toBe(false);
    expect(elements.hotelLegacyBookingsPanel.hidden).toBe(true);
    expect(elements.hotelV2BookingsDirectory.innerHTML).toContain('could not be loaded');
  });
  test('a foreign row cannot enter the Legacy table',async()=>{
    const {context,elements}=harness({listRows:[{id:BOOKING,hotel_id:V2}]});
    await context.loadHotelBookingsData();
    expect(elements.hotelBookingsTableBody.innerHTML).toContain('Error loading data');
    expect(elements.hotelV2BookingsDirectory.innerHTML).toContain('7 Kamares');
  });
  test('All Orders detail and old status/delete handlers route V2 to its workspace without writes',async()=>{
    const {context,calls}=harness();
    await context.viewHotelBookingDetails(BOOKING);
    await context.updateHotelBookingStatus(BOOKING,'cancelled');
    await context.deleteHotelBooking(BOOKING);
    expect(calls.filter(c=>c[0]==='workspace')).toEqual(Array(3).fill(['workspace',V2,'bookings']));
    expect(calls.some(c=>['MUTATION','confirm','prompt'].includes(c[0]))).toBe(false);
  });
  test('unknown booking ownership blocks legacy mutation without navigation',async()=>{
    const {context,calls}=harness({bookingHotel:FOREIGN});
    await context.updateHotelBookingStatus(BOOKING,'cancelled');
    await context.deleteHotelBooking(BOOKING);
    expect(calls.some(c=>['MUTATION','confirm','prompt','workspace'].includes(c[0]))).toBe(false);
  });
});
