/* Exact native hotel order modal; legacy controls and financial invariants are not bypassed. */
(function(root){
 'use strict';
 const UUID=/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
 let generation=0;
 const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=String(text);return n;};
 const money=(v,c)=>v!=null&&Number.isFinite(Number(v))&&/^[A-Z]{3}$/.test(c||'')?new Intl.NumberFormat('en-GB',{style:'currency',currency:c}).format(Number(v)):'—';
 const label=v=>typeof v==='string'?v:(v?.en||v?.pl||v?.he||'—');
 function card(title,rows){const c=el('section','hv2-admin-card');c.append(el('h4','',title));const dl=el('dl');for(const [k,v] of rows){const row=el('div');row.append(el('dt','',k),el('dd','',v??'—'));dl.append(row);}c.append(dl);return c;}
 function button(text,primary=false){const b=el('button',primary?'btn-primary':'btn-secondary',text);b.type='button';return b;}
 async function open({booking,property,client,refresh}){
  const modal=document.getElementById('hotelBookingDetailsModal'),content=document.getElementById('hotelBookingDetailsContent');
  if(!modal||!content||!UUID.test(booking?.id||'')||property?.id!==booking.hotel_id||property.architecture_version!=='rooms_v2')throw Error('Invalid booking scope');
  const seq=++generation;content.closest('.admin-modal-dialog')?.classList.add('hv2-order-dialog');modal.hidden=false;content.replaceChildren(el('div','table-loading','Loading verified order…'));
  const active=()=>seq===generation&&!modal.hidden;
  const repo=root.HotelsV2WorkspaceRepository;
  try{
   const [presentation,native]=await Promise.all([repo.getBookingsPaymentsPresentation(property.id,{publishedRoomsV2:true,limit:200}),client.rpc('hotel_v2_admin_dashboard_status_stage42',{p_booking_ids:[booking.id]})]);
   if(!active())return;
   const row=presentation.bookings.find(x=>x.booking_id===booking.id);
   if(!row||!UUID.test(row.reference))throw Error('Order could not be verified in the current history.');
   if(native.error||!Array.isArray(native.data)||native.data.length>1)throw Error('Native status unavailable');
   const state=native.data[0];
   if(state&&(state.booking_id!==booking.id||!['A','B','C'].includes(state.mode)||!['request_pending','payment_pending','confirmed','declined','cancelled','expired','payment_failed','compensation_required','compensated'].includes(state.status)||row.reference===booking.id))throw Error('Native status mismatch');
   if(!state&&row.reference!==booking.id)throw Error('Native order status missing');
   const status=state?.status||row.status;
   let info=null;
   if(state){
    const response=await client.rpc('hotel_v2_admin_order_controls_v1',{p_booking_id:booking.id});
    if(!active())return;
    const d=response.data;
    if(!response.error&&d?.booking_id===booking.id&&d.order_id===row.reference&&d.status===status&&d.mode===state.mode&&typeof d.can_archive==='boolean'&&typeof d.archived==='boolean')info=d;
   }
   const statusLabel={request_pending:'Awaiting partner',payment_pending:'Awaiting payment',expired:'Payment expired',compensation_required:'Payment review required',payment_failed:'Payment failed',compensated:'Refund recorded',confirmed:'Confirmed',declined:'Declined',cancelled:'Cancelled'}[status]||String(status).replaceAll('_',' ');
   const wrap=el('div','hotel-v2-order-modal'),header=el('header','hv2-admin-head');
   header.append(el('h3','',label(property.name_i18n)==='—'?property.slug:label(property.name_i18n)),el('span','hv2-admin-status',statusLabel));header.lastChild.dataset.status=status;
   wrap.append(header);
   const grid=el('div','hv2-admin-grid');
   const editable=Boolean(state&&['request_pending','payment_pending','confirmed'].includes(status)&&booking.updated_at);
   grid.append(card('Reservation',[['Order reference',row.reference],['Booking ID',row.booking_id],['Check-in',row.arrival_date],['Check-out',row.departure_date],['Guests',row.guest_count],['Mode',state?.mode],['Payment deadline',state?.payment_deadline?new Date(state.payment_deadline).toLocaleString('en-GB',{timeZone:'Asia/Nicosia'})+' (Cyprus)':null],['Accommodation',(row.allocation||[]).map(x=>label(x.room_name_i18n)+' × '+x.units).join(', ')||label(booking.room_type_name)],['Created',booking.created_at]]),
    card('Customer',[['Name',booking.customer_name],['Email',booking.customer_email],['Phone',booking.customer_phone],['Notes',booking.notes]]),
    card('Financial details',[['Total',money(row.customer_total,row.currency)],['Recorded online payment',money(row.payment?.paid,row.payment?.currency||row.currency)],['Online payment due',money(info?.fee_due??row.payment?.remaining,row.payment?.currency||row.currency)],['Payable to property',money(info?.due_to_partner,row.currency)],['Quoted commission',money(row.payment?.cypruseye_commission,row.currency)],['Quoted property share',money(row.payment?.partner_net,row.currency)],['Payment state',row.payment?.state]]));
   const controls=el('section','hv2-admin-card'),actions=el('div','hv2-admin-actions'),feedback=el('p','hv2-admin-feedback');feedback.setAttribute('role','status');
   controls.append(el('h4','','Booking controls'),el('p','hv2-admin-note','Dates, allocation, original quote and payment evidence are protected. Status changes must use verified workflow actions; payment is confirmed by Stripe.'));
   const reload=button('Refresh order');actions.append(reload);
   reload.onclick=async()=>{reload.disabled=true;try{const result=await client.from('hotel_bookings').select('*').eq('id',booking.id).eq('hotel_id',property.id).single();if(result.error||result.data?.id!==booking.id)throw Error('Order unavailable');if(active())await open({booking:result.data,property,client,refresh});}catch{if(active())feedback.textContent='Unable to refresh order.';}finally{reload.disabled=false;}};
   if(editable){
    const customerCard=grid.children[1],form=el('form','hv2-admin-form');
    function field(title,value,max,tag='input'){const label=el('label');label.append(el('span','hv2-admin-note',title));const input=el(tag);input.value=value??'';input.maxLength=max;label.append(input);form.append(label);return input;}
    const name=field('Customer name',booking.customer_name,160);name.required=true;
    const phone=field('Phone',booking.customer_phone,80),notes=field('Notes',booking.notes,2000,'textarea');
    form.append(el('p','hv2-admin-note','The verified booking email remains unchanged. Corrections of email, dates, guests and prices require a separate reviewed workflow.'));
    const save=button('Save customer details',true);save.type='submit';form.append(save);customerCard.append(form);
    form.addEventListener('submit',async e=>{e.preventDefault();if(!active()||save.disabled||!name.value.trim())return;save.disabled=true;
     try{
      const payload={customer_name:name.value.trim(),customer_phone:phone.value.trim()||null,notes:notes.value.trim()||null};
      const response=await client.from('hotel_bookings').update(payload).eq('id',booking.id).eq('hotel_id',property.id).eq('updated_at',booking.updated_at).select('id,customer_name,customer_phone,notes,updated_at').single();
      if(response.error||response.data?.id!==booking.id||response.data.customer_name!==payload.customer_name||response.data.customer_phone!==payload.customer_phone||response.data.notes!==payload.notes)throw Error('Contact correction not verified');
      if(active()){feedback.textContent='Customer details saved.';await refresh?.();if(active())reload.click();}
     }catch{if(active())feedback.textContent='Changes were not verified. Refresh the order before retrying.';}
     finally{save.disabled=false;}
    });
   }
   if(state&&status==='request_pending'&&state.mode==='A'){
    const access=await client.from('partner_service_fulfillments').select('id,partner_id,status').eq('resource_type','hotels').eq('booking_id',booking.id).eq('resource_id',property.id);
    if(!active())return;
    if(!access.error&&Array.isArray(access.data)&&access.data.length===1&&access.data[0].status==='pending_acceptance'&&UUID.test(access.data[0].partner_id||'')){
     const partnerId=access.data[0].partner_id;
     const session=await client.auth.getUser();
     if(!active())return;
     const membership=session.data?.user?.id?await client.from('partner_users').select('id,role').eq('partner_id',partnerId).eq('user_id',session.data.user.id).maybeSingle():null;
     if(!active())return;
     if(!membership?.error&&['owner','staff'].includes(membership?.data?.role)){
      const accept=button('Accept & request payment',true),decline=button('Decline request');actions.append(accept,decline);
      async function decide(action){
       const reason=action==='decline'?root.prompt('Reason for declining this request (3–500 characters):',''):null;
       if(action==='decline'&&(typeof reason!=='string'||reason.trim().length<3||reason.trim().length>500))return;
       if(!active()||!root.confirm(action==='accept'?'Accept this stay? Availability and the original quote will be checked by the server before requesting payment.':'Decline this request?'))return;
       accept.disabled=decline.disabled=true;
       try{
        const args={p_order_id:row.reference,p_partner_id:partnerId};if(action==='decline')args.p_reason=reason.trim();
        const result=await client.rpc(action==='accept'?'hotel_v2_partner_accept_request_114497':'hotel_v2_partner_decline_request_114497',args);
        if(result.error||result.data?.order_id!==row.reference||!((action==='accept'&&['payment_pending','confirmed'].includes(result.data.status))||(action==='decline'&&result.data.status==='declined')))throw Error('Decision not verified');
        if(active()){feedback.textContent='Decision saved.';await refresh?.();if(active())reload.click();}
       }catch{if(active())feedback.textContent='Decision not verified. Refresh before retrying.';}
      }
      accept.onclick=()=>decide('accept');decline.onclick=()=>decide('decline');
     }else controls.append(el('p','hv2-admin-note','Partner decision requires authorized membership for the exact property.'));
    }
   }
   if(state&&status==='confirmed'){
    const reviewButton=button('Review cancellation');actions.append(reviewButton);
    reviewButton.onclick=async()=>{reviewButton.disabled=true;try{
     const review=await repo.previewCancellationV1(row.reference);
     if(!active())return;if(review.order_id!==row.reference||review.booking_id!==booking.id)throw Error('Scope mismatch');
     if(!review.can_cancel){feedback.textContent='Cancellation unavailable: '+review.blockers.join(', ');return;}
     const form=el('div','hv2-admin-form');form.append(el('p','hv2-admin-note','Cancel stay and release room nights. No refund is issued. Review the original terms and handle any refund manually in Stripe.'));
     const reason=el('select');reason.setAttribute('aria-label','Cancellation reason');for(const [v,t] of [['customer_request','Customer request'],['property_request','Property request'],['operational_issue','Operational issue']]){const opt=el('option','',t);opt.value=v;reason.append(opt);}
     const checked=el('input');checked.type='checkbox';checked.style.width='auto';const checkLabel=el('label');checkLabel.append(checked,document.createTextNode(' I reviewed the cancellation terms.'));const apply=button('Cancel stay',true);apply.disabled=true;checked.onchange=()=>{apply.disabled=!checked.checked;};
     form.append(reason,checkLabel,apply);controls.append(form);
     apply.onclick=async()=>{if(!active()||!checked.checked||!root.confirm('Cancel this stay and release room nights? No refund will be issued.'))return;apply.disabled=true;try{const result=await repo.cancelConfirmedV1(review,reason.value,true);if(result.status!=='cancelled')throw Error('Unverified cancellation');if(active()){feedback.textContent='Stay cancelled.';await refresh?.();if(active())reload.click();}}catch{if(active())feedback.textContent='Result not verified. Refresh before retrying.';}};
    }catch{if(active())feedback.textContent='Cancellation could not be reviewed.';}finally{reviewButton.disabled=false;}};
   }
   if(status==='payment_pending'){
    controls.append(el('p','hv2-admin-note','Payment is awaiting the customer. The existing payment session and hold remain unchanged. No manual paid override is available.'));
    const copy=button('Copy payment reminder');actions.append(copy);
    copy.onclick=async()=>{try{await navigator.clipboard.writeText('Your hotel booking '+row.reference+' is awaiting payment. Sign in with the email used for your booking and open My Orders & Bookings: https://cypruseye.com/achievements.html?section=reservations');if(active())feedback.textContent='Reminder copied. Send it to the customer through your usual communication channel.';}catch{if(active())feedback.textContent='Could not copy reminder.';}};
   }
   if(info){
    if(status==='payment_pending'){
     controls.append(card('Payment notification',[['Original notice',info.original_notice_state],['Last reminder',info.reminder_state],['Reminder sent',info.reminder_sent_at?new Date(info.reminder_sent_at).toLocaleString('en-GB',{timeZone:'Asia/Nicosia'}):null]]));
     if(info.can_remind===true){
      const send=button('Send payment reminder',true);actions.append(send);
      send.onclick=async()=>{if(!active()||send.disabled||!root.confirm('Send a payment reminder to the verified booking email? This will not create another payment session.'))return;
       send.disabled=true;const id=root.crypto.randomUUID();
       try{
        const r=await client.rpc('hotel_v2_admin_queue_payment_reminder_v1',{p_booking_id:booking.id,p_request_id:id});
        if(r.error||r.data?.booking_id!==booking.id||r.data.reminder_id!==id||r.data.state!=='queued')throw Error('Reminder not verified');
        if(active())feedback.textContent='Payment reminder queued. Refresh order to check delivery.';
       }catch{if(active())feedback.textContent='Reminder result not verified. Refresh before retrying.';}
      };
     }
    }
    if(info.archived||info.can_archive){
     const archive=button(info.archived?'Restore order':'Archive order');actions.append(archive);
     archive.onclick=async()=>{const next=!info.archived;if(!active()||archive.disabled||!root.confirm(next?'Remove this completed order from All Orders? Booking and financial history will be preserved.':'Restore this order to All Orders?'))return;
      archive.disabled=true;
      try{
       const r=await client.rpc('hotel_v2_admin_archive_order_v1',{p_booking_id:booking.id,p_archived:next});
       if(r.error||r.data?.booking_id!==booking.id||r.data.order_id!==row.reference||r.data.archived!==next)throw Error('Archive not verified');
       if(active()){await refresh?.();if(active())modal.hidden=true;}
      }catch{if(active())feedback.textContent='Archive result not verified. Refresh before retrying.';}
     };
    }
   }else if(state)controls.append(el('p','hv2-admin-note','Additional administrative controls are unavailable. Refresh to check.'));
   controls.append(actions,feedback);grid.append(controls);wrap.append(grid);
   content.replaceChildren(wrap);
  }catch(error){if(active())content.replaceChildren(el('p','hv2-admin-note',error?.message||'Could not verify order. Refresh and retry.'));}
 }
 document.addEventListener('keydown',e=>{const m=document.getElementById('hotelBookingDetailsModal');if(e.key==='Escape'&&m&&!m.hidden){m.hidden=true;generation++;}});
 root.HotelV2OrderModal=Object.freeze({open});
})(window);
