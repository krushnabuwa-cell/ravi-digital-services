import React from 'react';
import { ArrowUpRight, Camera, CheckCircle2, UploadCloud } from 'lucide-react';
import './DocumentServiceCards.css';

const items = [
  {name:'Ration Card',portalService:'Ration Card – New / Changes',code:'01',kind:'FAMILY DOCUMENT',docs:['Aadhaar details of family members','Address proof','Family / existing ration card details, if applicable','Photographs, if required'],note:'New card, addition and correction may need different documents.'},
  {name:'Voter ID',portalService:'Voter ID – New / Correction',code:'02',kind:'ELECTION IDENTITY',docs:['Recent applicant photograph','Age proof','Ordinary residence / address proof','Existing EPIC details for correction, if applicable'],note:'New registration, shifting and correction use different forms.'},
  {name:'Udyam Registration',portalService:'Udyam / MSME Registration',code:'03',kind:'MSME REGISTRATION',docs:['Aadhaar details of proprietor / authorised signatory','PAN details','Business name, address and activity','GSTIN and bank details, where applicable'],note:'Information is verified under current Udyam portal requirements.'},
  {name:'Shop Act',portalService:'Shop Act / Gumasta Assistance',code:'04',kind:'MAHARASHTRA',docs:['Owner / employer details','Business name and address','Business commencement date and activity','Employee and premises details, as applicable'],note:'Registration or intimation depends on establishment category.'},
  {name:'FSSAI Food Licence',portalService:'FSSAI Food Licence Assistance',code:'05',kind:'FOOD BUSINESS',docs:['Applicant / proprietor details and photo','Business address proof','Food business activity and category','Premises and product details, as applicable'],note:'Licence category and checklist depend on the business.'},
  {name:'PF / EPFO',portalService:'PF / EPFO Processing Assistance',code:'06',kind:'EMPLOYEE SERVICES',docs:['UAN and member details, if available','Aadhaar / PAN details','Bank details and IFSC','Employer and service records, where applicable'],note:'Requests must be made by the eligible member or authorised employer.'}
];

function DocumentPreview({name,code}) {
  return <div className="pv-document-preview" aria-label={name+' illustrative document preview'}>
    <div className="pv-preview-top"><span>PV</span><b>DOCUMENT PREVIEW</b><small>{code}</small></div>
    <div className="pv-preview-body"><div className="pv-photo-placeholder"><Camera size={19}/><small>PHOTO</small></div><div className="pv-preview-lines"><i/><i/><i/><i/></div></div>
    <div className="pv-preview-bottom"><span/><span/><span/></div>
    <small className="pv-sample-tag">ILLUSTRATIVE · NOT OFFICIAL</small>
  </div>;
}

export default function DocumentServiceCards(){
  return <section className="pv-service-cards">
    <div className="pv-service-cards-heading"><div><label>DOCUMENT-WISE SERVICE DESK</label><h2>One service. One clear checklist.</h2><p>Review each service's initial checklist and contact us to confirm the current requirements before sharing documents.</p></div><span className="pv-secure-mark"><CheckCircle2 size={18}/> CHECKLIST FIRST</span></div>
    <div className="pv-doc-card-grid">{items.map(item=><article className="pv-doc-service-card" key={item.code}>
      <div className="pv-doc-card-head"><span>{item.code}</span><small>{item.kind}</small></div>
      <h3>{item.name}</h3>
      <DocumentPreview name={item.name} code={item.code}/>
      <div className="pv-checklist-label"><CheckCircle2 size={15}/> DOCUMENT CHECKLIST</div>
      <ul>{item.docs.map(doc=><li key={doc}>{doc}</li>)}</ul>
      <p className="pv-doc-card-note">{item.note}</p>
      <div className="pv-photo-hint"><Camera size={16}/><span><b>Applicant Photo</b><small>Separate candidate photo upload is available inside the secure customer portal.</small></span></div>
      <div className="pv-upload-explainer"><UploadCloud size={17}/><span><b>Upload documents securely</b><small>Login, create this service request, then choose each file and upload it separately. Submit All Documents when ready.</small></span></div>
      <a className="pv-upload-link" href={'/portal?service='+encodeURIComponent(item.portalService)}><UploadCloud size={16}/> Start request &amp; upload <ArrowUpRight size={16}/></a>
      <a className="pv-whatsapp-link" href={'https://wa.me/919156464793?text='+encodeURIComponent('Hello Pratishtha Ventures, I need assistance with '+item.name+'. Please share the current checklist and next steps.')} target="_blank" rel="noreferrer">Ask a question on WhatsApp <ArrowUpRight size={14}/></a>
    </article>)}</div>
    <p className="pv-doc-disclaimer">These are initial checklists for guidance, not official or final requirements. Exact documents can change by application type and current government portal rules. Upload only the documents requested for your application.</p>
  </section>;
}
