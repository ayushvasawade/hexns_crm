'use client';



import React, { useState, useMemo, useEffect } from 'react';

import Link from 'next/link';

import { useRouter } from 'next/navigation';

import { 

  ArrowLeft, 

  Plus, 

  Trash2, 

  Copy, 

  AlertTriangle, 

  Check, 

  Printer, 

  Save, 

  UserPlus,

  Search,

  Building,

  CheckCircle2,

  X

} from 'lucide-react';

import { useCrm } from '../../../context/CrmContext';

import { DocumentLineItem, PriceTier } from '../../../types/crm';

import { formatINR, formatDate, numberToWordsINR, getNextDocumentNumber } from '../../../lib/formatters';

import { Modal } from '../../../components/ui/Modal';

import { LetterheadLayout } from '../../../components/document/LetterheadLayout';
import { PricingSelector } from '../../../components/document/PricingSelector';
import { ServiceAutocomplete } from '../../../components/document/ServiceAutocomplete';

const SERVICE_CATEGORIES = [
  'Other / Custom Services',
  'Social Media Management',
  'Reels & Video Content',
  'Photography',
  'Videography & Production',
  'Video Editing',
  'Graphic Design',
  'Branding',
  'Packaging & Product Design',
  'Meta Ads / Performance Marketing',
  'Google Ads',
  'Content Writing',
  'AI Services',
  'Website & Digital',
  'Marketing Strategy',
  'Influencer & Creator Marketing',
  'Events & Launches',
];

const BILLING_UNITS = [
  'Per Deliverable',
  'Per Month',
  'Per Video',
  'Per Hour',
  'Per Post',
  'Per Project',
  'Per Unit',
  'Per Day',
  'Per Campaign',
];

export default function QuotationBuilderPage() {

  const router = useRouter();

  const { clients, services, packages, quotations, settings, isLoading, addQuotation, addClient, updateClient, addService } = useCrm();



  const [step, setStep] = useState<number>(1);



  // Stepper 1: Client Selection & Search Auto-Append

  const [selectedClientId, setSelectedClientId] = useState<string>(clients[0]?.id || '');

  const [clientSearchTerm, setClientSearchTerm] = useState<string>('');

  const [showAddClientModal, setShowAddClientModal] = useState(false);



  // Stepper 2: Quotation Details

  const suggestedQuoteNum = useMemo(
    () => getNextDocumentNumber(quotations.map(q => q.quotationNumber), settings.quotationPrefix || 'HEX-QT-', 16),
    [quotations, settings.quotationPrefix]
  );

  const [hasEditedQuoteNum, setHasEditedQuoteNum] = useState(false);

  const [quotationNumber, setQuotationNumber] = useState(suggestedQuoteNum);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!hasEditedQuoteNum) {
      setQuotationNumber(suggestedQuoteNum);
    }
  }, [suggestedQuoteNum, hasEditedQuoteNum]);

  const [quotationDate, setQuotationDate] = useState(new Date().toISOString().split('T')[0]);

  const [validityDays, setValidityDays] = useState(15);

  const [projectTitle, setProjectTitle] = useState('Digital Brand & Social Media Campaign');

  const [salesExecutive, setSalesExecutive] = useState('Vikram Malhotra');



  // Stepper 3: Line Items (Selected Services & Packages)

  const [selectedPackageToAdd, setSelectedPackageToAdd] = useState(packages[0]?.id || '');

  const [lineItems, setLineItems] = useState<DocumentLineItem[]>([]);

  // Stepper 4: Discounts and GST

  const [documentDiscountType, setDocumentDiscountType] = useState<'' | 'percentage' | 'fixed'>('');

  const [documentDiscountValue, setDocumentDiscountValue] = useState<number>(0);

  const [applyGst, setApplyGst] = useState<boolean>(true);
  // Stepper 5: Terms & Preview

  const [paymentTerms, setPaymentTerms] = useState('50% Advance + 50% Before Delivery');

  const [deliveryTimeline, setDeliveryTimeline] = useState('30 Days from advance sign-off');

  const [scopeNotes] = useState('Includes 2 rounds of creative revisions for each deliverable.');

  const [exclusions] = useState('Third-party ad spends and model fees are payable directly by the client.');

  const [termsAndConditions, setTermsAndConditions] = useState(settings.quotationTerms);

  const [internalNotes] = useState('');



  // Quick Client Form Modal State

  const [modalClientName, setModalClientName] = useState('');

  const [modalBrand, setModalBrand] = useState('');

  const [modalContact, setModalContact] = useState('');

  const [modalMobile, setModalMobile] = useState('');

  const [modalEmail, setModalEmail] = useState('');

  const [modalAddress, setModalAddress] = useState('');

  const [modalCity, setModalCity] = useState('');

  const [modalGstin, setModalGstin] = useState('');

  const [modalState, setModalState] = useState('Maharashtra');



  // Selected Client Entity

  const selectedClient = useMemo(() => {

    return clients.find(c => c.id === selectedClientId) || null;

  }, [clients, selectedClientId]);

  const [selectedClientAddress, setSelectedClientAddress] = useState('');
  const [selectedClientPhone, setSelectedClientPhone] = useState('');
  const [selectedClientBrand, setSelectedClientBrand] = useState('');

  React.useEffect(() => {
    if (selectedClient) {
      setSelectedClientAddress(selectedClient.registeredAddress || '');
      setSelectedClientPhone(selectedClient.mobile || selectedClient.officialPhone || '');
      setSelectedClientBrand(selectedClient.brandTradeName || '');
    } else {
      setSelectedClientAddress('');
      setSelectedClientPhone('');
      setSelectedClientBrand('');
    }
  }, [selectedClient]);



  // Filter clients based on search query

  const filteredClients = useMemo(() => {

    if (!clientSearchTerm.trim()) return clients;

    const q = clientSearchTerm.toLowerCase().trim();

    return clients.filter(c => 

      c.legalEntityName.toLowerCase().includes(q) ||

      c.brandTradeName.toLowerCase().includes(q) ||

      c.primaryContactPerson.toLowerCase().includes(q) ||

      (c.gstin && c.gstin.toLowerCase().includes(q)) ||

      c.mobile.includes(q)

    );

  }, [clients, clientSearchTerm]);


  // Check if an exact match already exists

  const hasExactClientMatch = useMemo(() => {

    const q = clientSearchTerm.trim().toLowerCase();

    if (!q) return false;

    return clients.some(c => 

      c.legalEntityName.toLowerCase() === q || 

      c.brandTradeName.toLowerCase() === q

    );

  }, [clients, clientSearchTerm]);



  // 1-Click Quick Add & Append Client from search query

  const handleQuickAddAndSelectClient = async (nameToUse?: string) => {

    const rawName = (nameToUse || clientSearchTerm).trim();

    if (!rawName) return;



    try {

      const newClient = await addClient({

        legalEntityName: rawName,

        brandTradeName: rawName,

        primaryContactPerson: '',

        officialPhone: '',

        mobile: '',

        billingEmail: '',

        registeredAddress: '',

        city: '',

        state: 'Maharashtra',

        stateCode: '27',

        pinCode: '',

        gstRegistered: false,

        gstin: '',

        pan: '',

        placeOfSupply: 'Maharashtra (27)',

        reverseCharge: false,

        taxExempt: false,

        clientSegment: 'One-Off',

        industryCategory: 'General Business',

        assignedAccountLead: salesExecutive,

        defaultPaymentTerms: paymentTerms,

        status: 'Active'

      });



      setSelectedClientId(newClient.id);

      setClientSearchTerm('');

    } catch (err: any) {

      alert(err?.message || 'Failed to create client');

    }

  };



  // Open modal prefilled with search name

  const handleOpenAddClientModalWithSearch = () => {

    const name = clientSearchTerm.trim();

    setModalClientName(name);

    setModalBrand(name);

    setShowAddClientModal(true);

  };



  // Determine intra-state vs inter-state from client Place of Supply

  const isInterState = selectedClient ? selectedClient.stateCode !== '27' : false;

  const validUntilDate = useMemo(() => {

    const d = new Date(quotationDate);

    d.setDate(d.getDate() + validityDays);

    return d.toISOString().split('T')[0];

  }, [quotationDate, validityDays]);



  // Handle adding service

  const handleAddServiceItem = (serviceId: string) => {

    const srv = services.find(s => s.id === serviceId);

    if (!srv) {
      return;
    }


    const initialTier: PriceTier = srv.defaultPrice > 0 ? 'DEFAULT' : srv.minPrice > 0 ? 'MIN' : 'CUSTOM';
    const initialPrice = srv.defaultPrice > 0 ? srv.defaultPrice : srv.minPrice;

    const newItem: DocumentLineItem = {

      id: `li-${Date.now()}`,

      serviceId: srv.id,

      serviceName: srv.serviceName,

      category: srv.category,

      description: srv.description,

      sacCode: srv.sacCode,

      quantity: 1,

      billingUnit: srv.billingUnit,

      minPrice: srv.minPrice,

      defaultPrice: srv.defaultPrice,

      maxPrice: srv.maxPrice,

      selectedTier: initialTier,

      negotiatedUnitPrice: initialPrice,

      isBelowMinWarning: false,

      itemDiscountType: 'fixed',

      itemDiscountValue: 0,

      itemDiscountAmount: 0,

      lineSubtotal: initialPrice,

      taxableAmount: initialPrice,

      gstRate: srv.gstRate,

      taxAmount: Math.round(initialPrice * (srv.gstRate / 100)),

      lineTotal: Math.round(initialPrice * (1 + srv.gstRate / 100))

    };


    setLineItems(prev => [...prev, newItem]);
  };


  // Handle adding package

  const handleAddPackageItem = () => {

    const pkg = packages.find(p => p.id === selectedPackageToAdd);

    if (!pkg) return;



    if (pkg.presentationMode === 'Consolidated' || pkg.items.length === 0) {
      const minPrice = pkg.minPrice ?? 0;
      const selectedTier: PriceTier = pkg.finalPrice > 0 ? 'DEFAULT' : minPrice > 0 ? 'MIN' : 'CUSTOM';
      const unitPrice = pkg.finalPrice > 0 ? pkg.finalPrice : minPrice;

      const newItem: DocumentLineItem = {

        id: `li-pkg-${Date.now()}`,

        serviceName: pkg.name,

        category: 'Bundled Package',
        packageId: pkg.id,

        description: pkg.description,

        sacCode: '998311',

        quantity: 1,

        billingUnit: 'Turnkey',

        minPrice,
        defaultPrice: pkg.finalPrice,
        maxPrice: pkg.standardPrice,

        selectedTier,

        negotiatedUnitPrice: unitPrice,

        isBelowMinWarning: false,

        itemDiscountType: 'fixed',

        itemDiscountValue: 0,

        itemDiscountAmount: 0,

        lineSubtotal: unitPrice,
        taxableAmount: unitPrice,

        gstRate: pkg.gstRate,

        taxAmount: Math.round(unitPrice * (pkg.gstRate / 100)),
        lineTotal: Math.round(unitPrice * (1 + pkg.gstRate / 100))

      };

      setLineItems(prev => [...prev, newItem]);

    } else {

      // Itemized: Add each item with the first carrying the total fee or proportional

      const packageWeight = pkg.items.reduce((total, item) => total + Math.max(item.defaultUnitPrice, 0), 0);
      const itemizedLines: DocumentLineItem[] = pkg.items.map((it, idx) => {
        const share = packageWeight > 0 ? it.defaultUnitPrice / packageWeight : 1 / pkg.items.length;
        const lineBase = pkg.finalPrice * share;
        const lineMinimum = (pkg.minPrice ?? 0) * share;
        const lineDefault = pkg.finalPrice * share;
        const lineTier: PriceTier = lineDefault > 0 ? 'DEFAULT' : lineMinimum > 0 ? 'MIN' : 'CUSTOM';
        const linePrice = lineDefault > 0 ? lineDefault : lineMinimum;
        return ({

        id: `li-pkg-${Date.now()}-${idx}`,

        serviceName: `${it.serviceName} (${pkg.name})`,

        category: 'Package Deliverable',
        packageId: pkg.id,

        description: `Deliverable included under ${pkg.name}`,

        sacCode: '998311',

        quantity: it.quantity,

        billingUnit: it.unit,

        minPrice: lineMinimum,
        defaultPrice: lineBase,
        maxPrice: pkg.standardPrice * share,
        selectedTier: lineTier,
        negotiatedUnitPrice: lineBase > 0 ? lineBase : linePrice,

        isBelowMinWarning: false,

        itemDiscountType: 'fixed',

        itemDiscountValue: 0,

        itemDiscountAmount: 0,

        lineSubtotal: lineBase > 0 ? lineBase : linePrice,
        taxableAmount: lineBase > 0 ? lineBase : linePrice,

        gstRate: pkg.gstRate,

        taxAmount: Math.round((lineBase > 0 ? lineBase : linePrice) * (pkg.gstRate / 100)),
        lineTotal: Math.round((lineBase > 0 ? lineBase : linePrice) * (1 + pkg.gstRate / 100))
        });
      });

      setLineItems(prev => [...prev, ...itemizedLines]);

    }

  };



  // Handle adding custom / other service
  const [savingServiceId, setSavingServiceId] = useState<string | null>(null);

  const handleAddOtherService = (initialName = '') => {
    const newItem: DocumentLineItem = {
      id: `li-other-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      serviceId: '__OTHER__',
      isOther: true,
      saveToCatalogue: false,
      isSavedToCatalogue: false,
      serviceName: initialName,
      category: 'Other / Custom Services',
      description: '',
      sacCode: '998311',
      quantity: 1,
      billingUnit: 'Per Deliverable',
      minPrice: 0,
      defaultPrice: 0,
      maxPrice: 0,
      selectedTier: 'CUSTOM',
      negotiatedUnitPrice: 0,
      isBelowMinWarning: false,
      itemDiscountType: 'fixed',
      itemDiscountValue: 0,
      itemDiscountAmount: 0,
      lineSubtotal: 0,
      taxableAmount: 0,
      gstRate: 18,
      taxAmount: 0,
      lineTotal: 0
    };
    setLineItems(prev => [...prev, newItem]);
  };

  const handleSaveLineItemToCatalogue = async (index: number) => {
    const item = lineItems[index];
    if (!item) return;
    if (!item.serviceName.trim()) {
      alert("Please enter a service name before saving to the catalogue.");
      return;
    }
    try {
      setSavingServiceId(item.id);
      const created = await addService({
        serviceName: item.serviceName.trim(),
        category: item.category || 'Other / Custom Services',
        description: item.description || '',
        billingUnit: item.billingUnit || 'Per Deliverable',
        sacCode: item.sacCode || '998311',
        minPrice: item.negotiatedUnitPrice > 0 ? item.negotiatedUnitPrice : 0,
        defaultPrice: item.negotiatedUnitPrice > 0 ? item.negotiatedUnitPrice : 0,
        maxPrice: item.negotiatedUnitPrice > 0 ? Math.round(item.negotiatedUnitPrice * 1.5) : 0,
        internalCostPrice: 0,
        gstRate: item.gstRate || 18,
        status: 'Active',
      });

      setLineItems(prev => prev.map((it, i) => i === index ? {
        ...it,
        serviceId: created.id,
        isOther: false,
        saveToCatalogue: false,
        isSavedToCatalogue: true
      } : it));
      alert(`Service "${created.serviceName}" has been added to your service catalogue!`);
    } catch (err: any) {
      alert(err?.message || 'Failed to save service to catalogue');
    } finally {
      setSavingServiceId(null);
    }
  };





  // Tier Quick Picker: MIN, DEFAULT, MAX

  const handleSelectTier = (index: number, tier: PriceTier) => {

    setLineItems(prev => prev.map((item, i) => {

      if (i !== index) return item;



      if (tier === 'CUSTOM') {
        return { ...item, selectedTier: tier };
      }
      if (item.defaultPrice === 0 && item.minPrice === 0) return item;

      let newPrice = item.defaultPrice;

      if (tier === 'MIN') newPrice = item.minPrice;

      if (tier === 'MAX') newPrice = item.maxPrice;



      const subtotal = item.quantity * newPrice;

      const discountAmt = item.itemDiscountType === 'percentage' 

        ? (subtotal * item.itemDiscountValue) / 100 

        : item.itemDiscountValue;

      const taxable = Math.max(0, subtotal - discountAmt);

      const tax = Math.round(taxable * (item.gstRate / 100));



      return {

        ...item,

        selectedTier: tier,

        negotiatedUnitPrice: newPrice,

        isBelowMinWarning: item.minPrice > 0 && newPrice < item.minPrice,

        itemDiscountAmount: discountAmt,

        lineSubtotal: subtotal,

        taxableAmount: taxable,

        taxAmount: tax,

        lineTotal: taxable + tax

      };

    }));

  };



  // Manual Negotiated Price Edit

  const handleNegotiatedPriceChange = (index: number, val: number) => {

    setLineItems(prev => prev.map((item, i) => {

      if (i !== index) return item;



      const subtotal = item.quantity * val;

      const discountAmt = item.itemDiscountType === 'percentage' 

        ? (subtotal * item.itemDiscountValue) / 100 

        : item.itemDiscountValue;

      const taxable = Math.max(0, subtotal - discountAmt);

      const tax = Math.round(taxable * (item.gstRate / 100));



      return {

        ...item,

        selectedTier: 'CUSTOM',

        negotiatedUnitPrice: val,

        isBelowMinWarning: item.minPrice > 0 && val < item.minPrice,

        itemDiscountAmount: discountAmt,

        lineSubtotal: subtotal,

        taxableAmount: taxable,

        taxAmount: tax,

        lineTotal: taxable + tax

      };

    }));

  };



  // Quantity Change

  const handleQuantityChange = (index: number, qty: number) => {

    setLineItems(prev => prev.map((item, i) => {

      if (i !== index) return item;

      const safeQty = Math.max(1, qty);

      const subtotal = safeQty * item.negotiatedUnitPrice;

      const discountAmt = item.itemDiscountType === 'percentage' 

        ? (subtotal * item.itemDiscountValue) / 100 

        : item.itemDiscountValue;

      const taxable = Math.max(0, subtotal - discountAmt);

      const tax = Math.round(taxable * (item.gstRate / 100));



      return {

        ...item,

        quantity: safeQty,

        itemDiscountAmount: discountAmt,

        lineSubtotal: subtotal,

        taxableAmount: taxable,

        taxAmount: tax,

        lineTotal: taxable + tax

      };

    }));

  };



  // Item Discount Change

  const handleItemDiscountChange = (index: number, type: 'percentage' | 'fixed', val: number) => {

    setLineItems(prev => prev.map((item, i) => {

      if (i !== index) return item;

      const subtotal = item.quantity * item.negotiatedUnitPrice;

      const discountAmt = type === 'percentage' ? (subtotal * val) / 100 : val;

      const taxable = Math.max(0, subtotal - discountAmt);

      const tax = Math.round(taxable * (item.gstRate / 100));



      return {

        ...item,

        itemDiscountType: type,

        itemDiscountValue: val,

        itemDiscountAmount: discountAmt,

        taxableAmount: taxable,

        taxAmount: tax,

        lineTotal: taxable + tax

      };

    }));

  };



  // Remove Item

  const handleRemoveLineItem = (index: number) => {

    setLineItems(prev => prev.filter((_, i) => i !== index));

  };



  // Duplicate Item

  const handleDuplicateLineItem = (index: number) => {

    const it = lineItems[index];

    setLineItems(prev => [...prev, { ...it, id: `li-dup-${Date.now()}` }]);

  };



  // Document Totals Calculations

  const totalLineSubtotal = useMemo(() => {

    return lineItems.reduce((acc, it) => acc + it.lineSubtotal, 0);

  }, [lineItems]);



  const totalItemDiscount = useMemo(() => {

    return lineItems.reduce((acc, it) => acc + it.itemDiscountAmount, 0);

  }, [lineItems]);



  const linesTaxableSum = totalLineSubtotal - totalItemDiscount;



  const discountError = useMemo(() => {
    if (documentDiscountValue < 0) return 'Discount cannot be negative';
    if (documentDiscountType === 'percentage' && documentDiscountValue > 100) {
      return 'Percentage must be between 0 and 100';
    }
    if (documentDiscountType === 'fixed' && documentDiscountValue > linesTaxableSum) {
      return 'Fixed discount cannot exceed applicable subtotal';
    }
    return '';
  }, [documentDiscountType, documentDiscountValue, linesTaxableSum]);

  const documentDiscountAmount = useMemo(() => {
    if (!documentDiscountType || documentDiscountValue <= 0 || discountError) return 0;
    if (documentDiscountType === 'percentage') {
      return Math.round((linesTaxableSum * documentDiscountValue) / 100);
    }
    return Math.min(linesTaxableSum, documentDiscountValue);
  }, [linesTaxableSum, documentDiscountType, documentDiscountValue, discountError]);



  const totalTaxableAmount = Math.max(0, linesTaxableSum - documentDiscountAmount);



  // GST Breakdown
  const totalGst = applyGst ? Math.round(totalTaxableAmount * 0.18) : 0;
  const cgstAmount = isInterState || !applyGst ? 0 : Math.round(totalGst / 2);
  const sgstAmount = isInterState || !applyGst ? 0 : Math.round(totalGst / 2);
  const igstAmount = isInterState && applyGst ? totalGst : 0;
  const grandTotal = totalTaxableAmount + totalGst;



  // Handle Save

  const handleSaveQuotation = async (status: 'Draft' | 'Sent') => {
    if (isSubmitting) return;
    if (discountError) {
      alert(discountError);
      return;
    }
    setIsSubmitting(true);
    try {

    let clientToUse = selectedClient;

    if (!clientToUse) {

      if (clientSearchTerm.trim()) {

        const rawName = clientSearchTerm.trim();

        try {

          const newClient = await addClient({

            legalEntityName: rawName,

            brandTradeName: rawName,

            primaryContactPerson: '',

            officialPhone: '',

            mobile: selectedClientPhone || '',

            billingEmail: '',

            registeredAddress: selectedClientAddress || '',

            city: '',

            state: 'Maharashtra',

            stateCode: '27',

            pinCode: '',

            gstRegistered: false,

            gstin: '',

            pan: '',

            placeOfSupply: 'Maharashtra (27)',

            reverseCharge: false,

            taxExempt: false,

            clientSegment: 'One-Off',

            industryCategory: 'General Business',

            assignedAccountLead: salesExecutive,

            defaultPaymentTerms: paymentTerms,

            status: 'Active'

          });

          setSelectedClientId(newClient.id);

          clientToUse = newClient;

        } catch (err: any) {

          alert(err?.message || 'Failed to auto-create client');

          return;

        }

      } else {

        alert("Please select or type a client name before saving the quotation.");

        setStep(1);

        return;

      }

    }



    if (lineItems.length === 0) {

      alert("Please add at least one service deliverable.");

      return;

    }

    const unpricedItem = lineItems.find(it => it.negotiatedUnitPrice <= 0);
    if (unpricedItem) {
      alert(`Please enter a valid rate (> ₹0) for "${unpricedItem.serviceName}". Custom rate is required.`);
      return;
    }



    try {

      // Auto-save any custom line items marked with saveToCatalogue in parallel
      const processedLines = await Promise.all(
        lineItems.map(async (item) => {
          if (item.saveToCatalogue && !item.isSavedToCatalogue && item.serviceName.trim()) {
            try {
              const created = await addService({
                serviceName: item.serviceName.trim(),
                category: item.category || 'Other / Custom Services',
                description: item.description || '',
                billingUnit: item.billingUnit || 'Per Deliverable',
                sacCode: item.sacCode || '998311',
                minPrice: item.negotiatedUnitPrice > 0 ? item.negotiatedUnitPrice : 0,
                defaultPrice: item.negotiatedUnitPrice > 0 ? item.negotiatedUnitPrice : 0,
                maxPrice: item.negotiatedUnitPrice > 0 ? Math.round(item.negotiatedUnitPrice * 1.5) : 0,
                internalCostPrice: 0,
                gstRate: item.gstRate || 18,
                status: 'Active',
              });
              return {
                ...item,
                serviceId: created.id,
                isOther: false,
                saveToCatalogue: false,
                isSavedToCatalogue: true
              };
            } catch (saveErr) {
              console.error('Failed to auto-save custom service to catalogue:', saveErr);
            }
          }
          return item;
        })
      );

      const saved = await addQuotation({

        quotationNumber,

        revisionNumber: 1,

        clientId: clientToUse.id,

        clientName: clientToUse.legalEntityName,

        clientAddress: selectedClientAddress.trim(),

        clientPhone: selectedClientPhone.trim(),

        brandName: selectedClientBrand.trim() || clientToUse.brandTradeName,

        projectTitle,

        quotationDate,

        validUntil: validUntilDate,

        placeOfSupply: clientToUse.placeOfSupply,

        isInterState: clientToUse.stateCode !== '27',

        salesExecutive,

        lineItems: processedLines,

        documentDiscountType: documentDiscountType || 'percentage',

        documentDiscountValue: documentDiscountType ? documentDiscountValue : 0,

        totalLineSubtotal,

        totalItemDiscount,

        documentDiscountAmount,

        totalTaxableAmount,

        cgstAmount,

        sgstAmount,

        igstAmount,

        grandTotal,

        applyGst,

        paymentTerms,

        deliveryTimeline,

        validityDays,

        scopeNotes,

        exclusions,

        termsAndConditions,

        internalNotes,

        status

      });



      if (clientToUse && (
        selectedClientAddress.trim() !== (clientToUse.registeredAddress || '') ||
        selectedClientPhone.trim() !== (clientToUse.mobile || clientToUse.officialPhone || '') ||
        selectedClientBrand.trim() !== (clientToUse.brandTradeName || '')
      )) {
        void updateClient(clientToUse.id, {
          registeredAddress: selectedClientAddress.trim(),
          mobile: selectedClientPhone.trim(),
          brandTradeName: selectedClientBrand.trim() || clientToUse.legalEntityName,
        }).catch((e) => {
          console.warn('Failed to sync client profile:', e);
        });
      }

      router.push(`/quotations/${saved.id}`);

    } catch (err: any) {

      alert(err?.message || 'Failed to save quotation');

    }
    } finally {
      setIsSubmitting(false);
    }
  };



  // Add Client Modal submission

  const handleModalSaveClient = async (e: React.FormEvent) => {

    e.preventDefault();

    if (!modalClientName) return;



    try {

      const newC = await addClient({

        legalEntityName: modalClientName,

        brandTradeName: modalBrand || modalClientName,

        primaryContactPerson: modalContact || "",

        officialPhone: "",

        mobile: modalMobile || "",

        billingEmail: modalEmail || "",

        registeredAddress: modalAddress || "",

        city: modalCity || "",

        state: modalState,

        pinCode: "",

        gstRegistered: Boolean(modalGstin),

        gstin: modalGstin || "",

        pan: modalGstin && modalGstin.length >= 12 ? modalGstin.substring(2, 12) : "",

        stateCode: modalState === 'Maharashtra' ? '27' : '29',

        placeOfSupply: `${modalState} (${modalState === 'Maharashtra' ? '27' : '29'})`,

        reverseCharge: false,

        taxExempt: false,

        clientSegment: 'One-Off',

        industryCategory: 'General Commerce',

        assignedAccountLead: salesExecutive,

        defaultPaymentTerms: paymentTerms,

        status: 'Active'

      });



      setSelectedClientId(newC.id);

      setShowAddClientModal(false);

    } catch (err: any) {

      alert(err?.message || 'Failed to create client');

    }

  };



  return (

    <div className="quotation-builder-page" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', paddingBottom: '3rem' }}>

      {/* Top Header */}

      <div className="no-print" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>

          <Link href="/quotations" style={{ padding: '6px', border: '1px solid #E5E7EB', borderRadius: '6px', color: '#4B5563', display: 'flex' }}>

            <ArrowLeft size={16} />

          </Link>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>

            <h1 style={{ fontSize: '20px', fontWeight: 700, color: '#171717', letterSpacing: '-0.02em' }}>

              Quotation Builder

            </h1>

            <p style={{ fontSize: '13px', color: '#737373' }}>

              Create multi-service estimate for {selectedClient?.brandTradeName || 'Client'}.

            </p>

          </div>

        </div>



        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>

          <button 

            onClick={() => handleSaveQuotation('Draft')}
            disabled={isSubmitting}

            style={{

              padding: '0.45rem 0.9rem',

              border: '1px solid #E5E7EB',

              borderRadius: '6px',

              fontSize: '13px',

              fontWeight: 600,

              backgroundColor: '#FFFFFF',

              color: '#171717',

              display: 'flex',

              alignItems: 'center',

              gap: '6px',

              opacity: isSubmitting ? 0.65 : 1,

              cursor: isSubmitting ? 'wait' : 'pointer'

            }}

          >

            <Save size={14} />

            <span>{isSubmitting ? 'Saving...' : 'Save Draft'}</span>

          </button>

          <button 

            onClick={() => handleSaveQuotation('Sent')}
            disabled={isSubmitting}

            style={{

              padding: '0.45rem 1rem',

              backgroundColor: '#171717',

              borderRadius: '6px',

              fontSize: '13px',

              fontWeight: 600,

              color: '#FFFFFF',

              display: 'flex',

              alignItems: 'center',

              gap: '6px',

              opacity: isSubmitting ? 0.65 : 1,

              cursor: isSubmitting ? 'wait' : 'pointer'

            }}

          >

            <Check size={14} />

            <span>{isSubmitting ? 'Generating...' : 'Generate & Send'}</span>

          </button>

        </div>

      </div>



      {/* Stepper Tabs */}

      <div className="no-print" style={{

        display: 'flex',

        alignItems: 'center',

        gap: '0.5rem',

        backgroundColor: '#FFFFFF',

        padding: '0.5rem',

        border: '1px solid #E5E7EB',

        borderRadius: '8px',

        overflowX: 'auto'

      }}>

        {[

          { num: 1, label: '1. Client' },

          { num: 2, label: '2. Details' },

          { num: 3, label: '3. Services & Pricing' },

          { num: 4, label: '4. Discounts & GST' },

          { num: 5, label: '5. Terms & A4 Preview' }

        ].map(s => (

          <button

            key={s.num}

            onClick={() => setStep(s.num)}

            style={{

              flex: 1,

              padding: '0.5rem 0.75rem',

              borderRadius: '6px',

              fontSize: '13px',

              fontWeight: step === s.num ? 700 : 500,

              backgroundColor: step === s.num ? '#171717' : 'transparent',

              color: step === s.num ? '#FFFFFF' : '#4B5563',

              textAlign: 'center',

              whiteSpace: 'nowrap',

              transition: 'all 0.15s ease'

            }}

          >

            {s.label}

          </button>

        ))}

      </div>



      {/* SECTION 1: Client Selection & Search Auto-Append */}

      {step === 1 && (

        <div style={{

          backgroundColor: '#FFFFFF',

          border: '1px solid #E5E7EB',

          borderRadius: '8px',

          padding: '1.5rem',

          display: 'flex',

          flexDirection: 'column',

          gap: '1.25rem'

        }}>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>

            <div>

              <h2 style={{ fontSize: '15px', fontWeight: 700, color: '#171717' }}>Client Entity</h2>

              <p style={{ fontSize: '13px', color: '#737373' }}>

                Search existing clients or type a name to automatically add them to this quotation.

              </p>

            </div>

            <button 

              type="button" 

              onClick={() => handleOpenAddClientModalWithSearch()}

              style={{

                display: 'flex',

                alignItems: 'center',

                gap: '6px',

                padding: '0.45rem 0.85rem',

                border: '1px solid #E5E7EB',

                borderRadius: '6px',

                fontSize: '12.5px',

                fontWeight: 600,

                color: '#171717',

                backgroundColor: '#FFFFFF'

              }}

            >

              <UserPlus size={14} />

              <span>+ Add Client (Full Form)</span>

            </button>

          </div>



          {/* Search Input Bar */}

          <div>

            <label style={{ fontSize: '12px', fontWeight: 600, color: '#4B5563', display: 'block', marginBottom: '6px' }}>

              Search or Enter Client Name *

            </label>

            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>

              <div style={{ position: 'absolute', left: '12px', color: '#9CA3AF', pointerEvents: 'none', display: 'flex' }}>

                <Search size={16} />

              </div>

              <input 

                type="text"

                placeholder="Type client or brand name (e.g. Acme Media Corp, Tata Motors)..."

                value={clientSearchTerm}

                onChange={(e) => setClientSearchTerm(e.target.value)}

                onKeyDown={(e) => {

                  if (e.key === 'Enter') {

                    e.preventDefault();

                    if (!hasExactClientMatch && clientSearchTerm.trim()) {

                      handleQuickAddAndSelectClient();

                    }

                  }

                }}

                style={{

                  width: '100%',

                  padding: '0.65rem 2.5rem 0.65rem 2.4rem',

                  border: '1px solid #D1D5DB',

                  borderRadius: '6px',

                  fontSize: '14px',

                  outline: 'none',

                  backgroundColor: '#FFFFFF',

                  color: '#171717'

                }}

              />

              {clientSearchTerm && (

                <button 

                  type="button"

                  onClick={() => setClientSearchTerm('')}

                  style={{

                    position: 'absolute',

                    right: '12px',

                    color: '#9CA3AF',

                    border: 'none',

                    background: 'transparent',

                    cursor: 'pointer',

                    display: 'flex',

                    padding: '2px'

                  }}

                  title="Clear search"

                >

                  <X size={15} />

                </button>

              )}

            </div>

            <p style={{ fontSize: '11.5px', color: '#6B7280', marginTop: '4px' }}>

              💡 If the client does not exist, type their name and press <strong>Enter</strong> or click <strong>Quick Add</strong> to append them automatically.

            </p>

          </div>



          {/* Auto-Append / Not Found Prompt when user types a new client name */}

          {clientSearchTerm.trim() && !hasExactClientMatch && (

            <div style={{

              padding: '1rem',

              backgroundColor: '#FAFAFA',

              border: '1px dashed #D1D5DB',

              borderRadius: '8px',

              display: 'flex',

              alignItems: 'center',

              justifyContent: 'space-between',

              flexWrap: 'wrap',

              gap: '1rem'

            }}>

              <div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>

                  <Building size={16} style={{ color: '#171717' }} />

                  <span style={{ fontSize: '13.5px', fontWeight: 600, color: '#171717' }}>

                    Client &quot;{clientSearchTerm.trim()}&quot; not found in records

                  </span>

                </div>

                <p style={{ fontSize: '12px', color: '#6B7280', marginTop: '2px' }}>

                  Would you like to add and append this client to your quotation right now?

                </p>

              </div>



              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>

                <button

                  type="button"

                  onClick={() => handleQuickAddAndSelectClient()}

                  style={{

                    padding: '0.45rem 1rem',

                    backgroundColor: '#171717',

                    color: '#FFFFFF',

                    borderRadius: '6px',

                    fontSize: '12.5px',

                    fontWeight: 600,

                    display: 'flex',

                    alignItems: 'center',

                    gap: '6px'

                  }}

                >

                  <Plus size={14} />

                  <span>Quick Add &quot;{clientSearchTerm.trim()}&quot; & Select</span>

                </button>

                <button

                  type="button"

                  onClick={handleOpenAddClientModalWithSearch}

                  style={{

                    padding: '0.45rem 0.85rem',

                    border: '1px solid #E5E7EB',

                    borderRadius: '6px',

                    fontSize: '12.5px',

                    fontWeight: 500,

                    color: '#4B5563',

                    backgroundColor: '#FFFFFF'

                  }}

                >

                  Add with Full Details...

                </button>

              </div>

            </div>

          )}



          {/* Client Suggestions List (when typing or searching) */}

          {clientSearchTerm.trim() && filteredClients.length > 0 && (

            <div style={{

              border: '1px solid #E5E7EB',

              borderRadius: '6px',

              overflow: 'hidden',

              backgroundColor: '#FFFFFF'

            }}>

              <div style={{ padding: '0.5rem 0.75rem', backgroundColor: '#F9FAFB', borderBottom: '1px solid #E5E7EB', fontSize: '11.5px', fontWeight: 600, color: '#6B7280', textTransform: 'uppercase' }}>

                Existing Matching Clients ({filteredClients.length})

              </div>

              <div style={{ maxHeight: '200px', overflowY: 'auto' }}>

                {filteredClients.map(c => (

                  <div

                    key={c.id}

                    onClick={() => {

                      setSelectedClientId(c.id);

                      setClientSearchTerm('');

                    }}

                    style={{

                      padding: '0.65rem 0.85rem',

                      borderBottom: '1px solid #F3F4F6',

                      display: 'flex',

                      alignItems: 'center',

                      justifyContent: 'space-between',

                      cursor: 'pointer',

                      transition: 'background-color 0.1s ease',

                      backgroundColor: selectedClientId === c.id ? '#F9FAFB' : '#FFFFFF'

                    }}

                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#F9FAFB')}

                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = selectedClientId === c.id ? '#F9FAFB' : '#FFFFFF')}

                  >

                    <div>

                      <div style={{ fontWeight: 600, fontSize: '13px', color: '#171717' }}>

                        {c.legalEntityName} {c.brandTradeName && c.brandTradeName !== c.legalEntityName ? `(${c.brandTradeName})` : ''}

                      </div>

                      <div style={{ fontSize: '11.5px', color: '#6B7280' }}>

                        {c.placeOfSupply} • {c.gstin || 'Unregistered'} • Contact: {c.primaryContactPerson} ({c.mobile})

                      </div>

                    </div>

                    <button

                      type="button"

                      style={{

                        padding: '0.3rem 0.65rem',

                        border: '1px solid #D1D5DB',

                        borderRadius: '4px',

                        fontSize: '11.5px',

                        fontWeight: 600,

                        color: '#171717',

                        backgroundColor: '#FFFFFF'

                      }}

                    >

                      Select

                    </button>

                  </div>

                ))}

              </div>

            </div>

          )}



          {/* Selected Client Card */}

          {selectedClient ? (

            <div style={{

              padding: '1.25rem',

              backgroundColor: '#F9FAFB',

              border: '1px solid #E5E7EB',

              borderRadius: '8px',

              display: 'flex',

              flexDirection: 'column',

              gap: '0.85rem'

            }}>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.5rem' }}>

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>

                  <CheckCircle2 size={16} style={{ color: '#15803D' }} />

                  <span style={{ fontSize: '12px', fontWeight: 700, color: '#15803D', textTransform: 'uppercase', letterSpacing: '0.04em' }}>

                    Selected Client for Quotation

                  </span>

                </div>

                <div style={{ display: 'flex', gap: '0.5rem' }}>

                  <button 

                    type="button"

                    onClick={() => {

                      setSelectedClientId('');

                      setClientSearchTerm('');

                    }}

                    style={{

                      padding: '0.3rem 0.65rem',

                      border: '1px solid #D1D5DB',

                      borderRadius: '5px',

                      fontSize: '11.5px',

                      fontWeight: 600,

                      color: '#4B5563',

                      backgroundColor: '#FFFFFF',

                      display: 'flex',

                      alignItems: 'center',

                      gap: '4px'

                    }}

                  >

                    <Search size={12} />

                    <span>Change Client</span>

                  </button>

                </div>

              </div>



              <div style={{

                display: 'grid',

                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',

                gap: '1rem',

                fontSize: '13px'

              }}>

                <div>

                  <span style={{ fontSize: '11px', color: '#737373', fontWeight: 600, textTransform: 'uppercase' }}>Billing Entity & Brand</span>

                  <div style={{ fontWeight: 700, fontSize: '14px', color: '#171717', marginTop: '2px' }}>{selectedClient.legalEntityName}</div>

                  <div style={{ marginTop: '6px' }}>
                    <label style={{ fontSize: '11px', color: '#6B7280', display: 'block' }}>Brand Name:</label>
                    <input 
                      type="text"
                      value={selectedClientBrand}
                      onChange={(e) => setSelectedClientBrand(e.target.value)}
                      placeholder="Brand Name"
                      style={{ width: '100%', padding: '0.35rem 0.5rem', border: '1px solid #D1D5DB', borderRadius: '4px', fontSize: '12px', marginTop: '2px' }}
                    />
                  </div>

                </div>

                <div>

                  <span style={{ fontSize: '11px', color: '#737373', fontWeight: 600, textTransform: 'uppercase' }}>Contact Number</span>

                  <input 
                    type="text"
                    value={selectedClientPhone}
                    onChange={(e) => setSelectedClientPhone(e.target.value)}
                    placeholder="Contact No (leave blank if none)"
                    style={{ width: '100%', padding: '0.35rem 0.5rem', border: '1px solid #D1D5DB', borderRadius: '4px', fontSize: '12px', marginTop: '2px' }}
                  />

                  <div style={{ marginTop: '8px' }}>
                    <span style={{ fontSize: '11px', color: '#737373', fontWeight: 600, textTransform: 'uppercase' }}>GST & Place of Supply</span>
                    <div style={{ fontFamily: 'monospace', fontWeight: 600, marginTop: '2px' }}>{selectedClient.gstin || 'Unregistered'}</div>
                    <div style={{ fontSize: '12px', color: selectedClient.stateCode === '27' ? '#15803D' : '#2563EB', fontWeight: 600 }}>
                      {selectedClient.placeOfSupply}
                    </div>
                  </div>

                </div>

                <div>

                  <span style={{ fontSize: '11px', color: '#737373', fontWeight: 600, textTransform: 'uppercase' }}>Address (Leave blank if none)</span>

                  <textarea 
                    value={selectedClientAddress}
                    onChange={(e) => setSelectedClientAddress(e.target.value)}
                    placeholder="Client address (leave blank if none)"
                    rows={3}
                    style={{ width: '100%', padding: '0.35rem 0.5rem', border: '1px solid #D1D5DB', borderRadius: '4px', fontSize: '12px', marginTop: '2px', resize: 'vertical' }}
                  />

                </div>

              </div>

            </div>

          ) : !clientSearchTerm.trim() && (

            <div style={{

              padding: '1.5rem',

              backgroundColor: '#FAFAFA',

              border: '1px dashed #D1D5DB',

              borderRadius: '8px',

              textAlign: 'center'

            }}>

              <Building size={28} style={{ color: '#9CA3AF', margin: '0 auto 8px' }} />

              <p style={{ fontWeight: 600, color: '#171717', fontSize: '13.5px' }}>

                {clients.length === 0 ? 'No clients in records yet' : 'No client selected'}

              </p>

              <p style={{ fontSize: '12.5px', color: '#6B7280', maxWidth: '400px', margin: '4px auto 12px' }}>

                Type the client or company name in the search bar above. If it does not exist, it will be automatically appended to your quotation.

              </p>

              {clients.length > 0 && (

                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0.5rem', marginTop: '0.75rem' }}>

                  {clients.slice(0, 4).map(c => (

                    <button

                      key={c.id}

                      type="button"

                      onClick={() => setSelectedClientId(c.id)}

                      style={{

                        padding: '0.35rem 0.75rem',

                        border: '1px solid #E5E7EB',

                        borderRadius: '20px',

                        fontSize: '12px',

                        color: '#171717',

                        backgroundColor: '#FFFFFF',

                        fontWeight: 500

                      }}

                    >

                      {c.brandTradeName || c.legalEntityName}

                    </button>

                  ))}

                </div>

              )}

            </div>

          )}



          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.5rem' }}>

            <button 

              type="button"

              onClick={() => {

                if (selectedClient) {

                  setStep(2);

                } else if (clientSearchTerm.trim()) {

                  handleQuickAddAndSelectClient();

                  setStep(2);

                } else {

                  alert("Please type a client name or select an existing client to proceed.");

                }

              }}

              style={{ padding: '0.55rem 1.35rem', background: '#171717', color: '#FFFFFF', borderRadius: '6px', fontWeight: 600, fontSize: '13.5px' }}

            >

              Next: Quotation Details →

            </button>

          </div>

        </div>

      )}



      {/* SECTION 2: Quotation Details */}

      {step === 2 && (

        <div style={{

          backgroundColor: '#FFFFFF',

          border: '1px solid #E5E7EB',

          borderRadius: '8px',

          padding: '1.5rem',

          display: 'flex',

          flexDirection: 'column',

          gap: '1.25rem'

        }}>

          <h2 style={{ fontSize: '15px', fontWeight: 700, color: '#171717' }}>Quotation Parameters</h2>



          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem' }}>

            <div>

              <label style={{ fontSize: '12px', fontWeight: 600, color: '#4B5563' }}>Quotation Number</label>

              <input 

                type="text" 

                value={quotationNumber}

                onChange={(e) => {
                  setHasEditedQuoteNum(true);
                  setQuotationNumber(e.target.value);
                }}

                style={{ width: '100%', padding: '0.5rem', border: '1px solid #E5E7EB', borderRadius: '4px', marginTop: '4px', fontFamily: 'monospace' }}

              />

            </div>

            <div>

              <label style={{ fontSize: '12px', fontWeight: 600, color: '#4B5563' }}>Quotation Date</label>

              <input 

                type="date" 

                value={quotationDate}

                onChange={(e) => setQuotationDate(e.target.value)}

                style={{ width: '100%', padding: '0.5rem', border: '1px solid #E5E7EB', borderRadius: '4px', marginTop: '4px' }}

              />

            </div>

            <div>

              <label style={{ fontSize: '12px', fontWeight: 600, color: '#4B5563' }}>Validity (Days)</label>

              <input 

                type="number" 

                value={validityDays}

                onChange={(e) => setValidityDays(Number(e.target.value))}

                style={{ width: '100%', padding: '0.5rem', border: '1px solid #E5E7EB', borderRadius: '4px', marginTop: '4px' }}

              />

              <span style={{ fontSize: '11px', color: '#737373' }}>Expires on: {formatDate(validUntilDate)}</span>

            </div>

          </div>



          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1rem' }}>

            <div>

              <label style={{ fontSize: '12px', fontWeight: 600, color: '#4B5563' }}>Project / Campaign Reference *</label>

              <input 

                type="text" 

                required

                value={projectTitle}

                onChange={(e) => setProjectTitle(e.target.value)}

                placeholder="e.g. Autumn Product Shoot & Performance Ads"

                style={{ width: '100%', padding: '0.5rem', border: '1px solid #E5E7EB', borderRadius: '4px', marginTop: '4px' }}

              />

            </div>

            <div>

              <label style={{ fontSize: '12px', fontWeight: 600, color: '#4B5563' }}>Sales Account Lead</label>

              <input 

                type="text" 

                value={salesExecutive}

                onChange={(e) => setSalesExecutive(e.target.value)}

                style={{ width: '100%', padding: '0.5rem', border: '1px solid #E5E7EB', borderRadius: '4px', marginTop: '4px' }}

              />

            </div>

          </div>



          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '1rem' }}>

            <button 

              onClick={() => setStep(1)}

              style={{ padding: '0.5rem 1rem', border: '1px solid #E5E7EB', borderRadius: '6px', background: '#FFFFFF' }}

            >

              ← Back to Client

            </button>

            <button 

              onClick={() => setStep(3)}

              style={{ padding: '0.5rem 1.25rem', background: '#171717', color: '#FFFFFF', borderRadius: '6px', fontWeight: 600 }}

            >

              Next: Services & Price Tiers →

            </button>

          </div>

        </div>

      )}



      {/* SECTION 3: Services & Mandatory Price Tier Quick Selectors */}

      {step === 3 && (

        <div style={{

          backgroundColor: '#FFFFFF',

          border: '1px solid #E5E7EB',

          borderRadius: '8px',

          padding: '1.5rem',

          display: 'flex',

          flexDirection: 'column',

          gap: '1.25rem'

        }}>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>

            <div>

              <h2 style={{ fontSize: '15px', fontWeight: 700, color: '#171717' }}>Service Deliverables & Price Selection</h2>

              <p style={{ fontSize: '13px', color: '#737373' }}>

                Quick-pick Min, Default, or Max price. Rates remain editable with margin safety warnings.

              </p>

            </div>

          </div>



          {/* Add Item Bar */}

          <div style={{

            display: 'grid',

            gridTemplateColumns: '2fr 1fr auto auto',

            gap: '0.75rem',

            padding: '1rem',

            backgroundColor: '#F9FAFB',

            border: '1px solid #E5E7EB',

            borderRadius: '6px'

          }}>

            <div>

              <label style={{ fontSize: '11px', fontWeight: 600, color: '#4B5563', textTransform: 'uppercase' }}>

                Pick from service catalogue
              </label>

              <ServiceAutocomplete
                services={services}
                isLoading={isLoading}
                onSelect={(service) => handleAddServiceItem(service.id)}
                onSelectOther={(customName) => handleAddOtherService(customName)}
              />
            </div>



            <div>

              <label style={{ fontSize: '11px', fontWeight: 600, color: '#4B5563', textTransform: 'uppercase' }}>

                Or Pick Bundled Package

              </label>

              <select 

                value={selectedPackageToAdd}

                onChange={(e) => setSelectedPackageToAdd(e.target.value)}

                style={{ width: '100%', padding: '0.45rem', border: '1px solid #E5E7EB', borderRadius: '4px', marginTop: '2px', fontSize: '13px' }}

              >

                {packages.map(p => (

                  <option key={p.id} value={p.id}>{p.name} ({formatINR(p.finalPrice)})</option>

                ))}

              </select>

            </div>



            <div style={{ display: 'flex', alignItems: 'flex-end', gap: '0.5rem' }}>

              <button 

                type="button" 

                onClick={handleAddPackageItem}

                style={{ padding: '0.5rem 0.85rem', background: '#2563EB', color: '#FFFFFF', borderRadius: '4px', fontSize: '12.5px', fontWeight: 600, cursor: 'pointer' }}

              >

                + Add Package

              </button>

            </div>

            <div style={{ display: 'flex', alignItems: 'flex-end', gap: '0.5rem' }}>

              <button 

                type="button" 

                onClick={() => handleAddOtherService()}

                style={{
                  padding: '0.5rem 0.85rem',
                  background: '#EFF6FF',
                  border: '1px solid #BFDBFE',
                  color: '#1D4ED8',
                  borderRadius: '4px',
                  fontSize: '12.5px',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  cursor: 'pointer'
                }}

              >

                <Plus size={14} />
                <span>+ Add Other Service</span>

              </button>

            </div>

          </div>



          {/* Line Items List */}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>

            {lineItems.map((item, idx) => (

              <div 

                key={item.id}

                style={{

                  padding: '1rem',

                  border: item.isBelowMinWarning ? '1px solid #FCA5A5' : '1px solid #E5E7EB',

                  backgroundColor: item.isBelowMinWarning ? '#FFF5F5' : '#FFFFFF',

                  borderRadius: '6px',

                  display: 'flex',

                  flexDirection: 'column',

                  gap: '0.75rem'

                }}

              >

                {/* Header row */}

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem' }}>

                  {(item.isOther || item.serviceId === '__OTHER__') ? (
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '11px', fontWeight: 700, color: '#1D4ED8', backgroundColor: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: '4px', padding: '1px 6px' }}>
                          ✨ Other / Custom Service
                        </span>
                        <span style={{ fontSize: '11px', color: '#6B7280' }}>SAC {item.sacCode}</span>
                      </div>

                      <div>
                        <input
                          type="text"
                          placeholder="Enter service name (e.g. Influencer Collaboration Shoot) *"
                          value={item.serviceName}
                          onChange={(e) => {
                            const val = e.target.value;
                            setLineItems(prev => prev.map((it, i) => i === idx ? { ...it, serviceName: val } : it));
                          }}
                          style={{ width: '100%', padding: '6px 10px', border: '1px solid #D1D5DB', borderRadius: '4px', fontSize: '14px', fontWeight: 700 }}
                        />
                      </div>

                      <div>
                        <input
                          type="text"
                          placeholder="Deliverable description or scope notes (optional)"
                          value={item.description || ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            setLineItems(prev => prev.map((it, i) => i === idx ? { ...it, description: val } : it));
                          }}
                          style={{ width: '100%', padding: '5px 8px', border: '1px solid #E5E7EB', borderRadius: '4px', fontSize: '12px', color: '#4B5563' }}
                        />
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
                        <div>
                          <label style={{ display: 'block', fontSize: '11px', color: '#6B7280', marginBottom: '2px', fontWeight: 600 }}>Category</label>
                          <select
                            value={item.category || 'Other / Custom Services'}
                            onChange={(e) => {
                              const val = e.target.value;
                              setLineItems(prev => prev.map((it, i) => i === idx ? { ...it, category: val } : it));
                            }}
                            style={{ width: '100%', padding: '4px 6px', border: '1px solid #E5E7EB', borderRadius: '4px', fontSize: '12px' }}
                          >
                            {SERVICE_CATEGORIES.map(cat => (
                              <option key={cat} value={cat}>{cat}</option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label style={{ display: 'block', fontSize: '11px', color: '#6B7280', marginBottom: '2px', fontWeight: 600 }}>Billing Unit</label>
                          <select
                            value={item.billingUnit || 'Per Deliverable'}
                            onChange={(e) => {
                              const val = e.target.value;
                              setLineItems(prev => prev.map((it, i) => i === idx ? { ...it, billingUnit: val } : it));
                            }}
                            style={{ width: '100%', padding: '4px 6px', border: '1px solid #E5E7EB', borderRadius: '4px', fontSize: '12px' }}
                          >
                            {BILLING_UNITS.map(unit => (
                              <option key={unit} value={unit}>{unit}</option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label style={{ display: 'block', fontSize: '11px', color: '#6B7280', marginBottom: '2px', fontWeight: 600 }}>SAC Code</label>
                          <input
                            type="text"
                            value={item.sacCode || '998311'}
                            onChange={(e) => {
                              const val = e.target.value;
                              setLineItems(prev => prev.map((it, i) => i === idx ? { ...it, sacCode: val } : it));
                            }}
                            style={{ width: '100%', padding: '4px 6px', border: '1px solid #E5E7EB', borderRadius: '4px', fontSize: '12px', fontFamily: 'monospace' }}
                          />
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', paddingTop: '4px' }}>
                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '12px', color: '#374151', cursor: 'pointer', fontWeight: 500 }}>
                          <input
                            type="checkbox"
                            checked={Boolean(item.saveToCatalogue)}
                            disabled={item.isSavedToCatalogue}
                            onChange={(e) => {
                              const checked = e.target.checked;
                              setLineItems(prev => prev.map((it, i) => i === idx ? { ...it, saveToCatalogue: checked } : it));
                            }}
                          />
                          <span>Save this service to service list (catalogue)</span>
                        </label>
                        {item.isSavedToCatalogue ? (
                          <span style={{ fontSize: '11.5px', color: '#16A34A', display: 'inline-flex', alignItems: 'center', gap: '3px', fontWeight: 600 }}>
                            <Check size={13} /> Added to service catalogue
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={savingServiceId === item.id || !item.serviceName.trim()}
                            onClick={() => handleSaveLineItemToCatalogue(idx)}
                            style={{
                              padding: '3px 9px',
                              fontSize: '11.5px',
                              fontWeight: 600,
                              backgroundColor: '#EFF6FF',
                              border: '1px solid #BFDBFE',
                              borderRadius: '4px',
                              color: '#1D4ED8',
                              cursor: item.serviceName.trim() ? 'pointer' : 'not-allowed',
                              opacity: item.serviceName.trim() ? 1 : 0.6
                            }}
                          >
                            {savingServiceId === item.id ? 'Saving...' : '+ Save to Catalogue Now'}
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div>

                      <span style={{ fontSize: '11px', fontWeight: 600, color: '#2563EB', textTransform: 'uppercase' }}>

                        {item.category || 'Service'} • SAC {item.sacCode}

                      </span>
                      {item.defaultPrice === 0 && item.minPrice === 0 && (
                        <span style={{ marginLeft: '8px', fontSize: '11px', fontWeight: 600, color: '#B45309', backgroundColor: '#FEF3C7', padding: '1px 6px', borderRadius: '4px', border: '1px solid #FCD34D' }}>
                          Custom rate required
                        </span>
                      )}

                      <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#171717' }}>{item.serviceName}</h3>

                      <p style={{ fontSize: '12px', color: '#737373' }}>{item.description}</p>

                    </div>
                  )}



                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>

                    <button 

                      onClick={() => handleDuplicateLineItem(idx)}

                      style={{ padding: '4px', color: '#4B5563', border: '1px solid #E5E7EB', borderRadius: '4px' }}

                      title="Duplicate Line"

                    >

                      <Copy size={13} />

                    </button>

                    <button 

                      onClick={() => handleRemoveLineItem(idx)}

                      style={{ padding: '4px', color: '#DC2626', border: '1px solid #E5E7EB', borderRadius: '4px' }}

                      title="Remove Line"

                    >

                      <Trash2 size={13} />

                    </button>

                  </div>

                </div>



                {/* MANDATORY PRICE SELECTION CONTROLS */}

                <div style={{

                  display: 'grid',

                  gridTemplateColumns: 'auto 1fr 120px 140px 140px',

                  gap: '1rem',

                  alignItems: 'center',

                  backgroundColor: item.isBelowMinWarning ? 'transparent' : '#F9FAFB',

                  padding: '0.75rem',

                  borderRadius: '6px'

                }}>

                  {(item.isOther || item.serviceId === '__OTHER__') ? (
                    <div>
                      <label style={{ fontSize: '11px', fontWeight: 600, color: '#374151', display: 'block', marginBottom: '3px' }}>
                        Agreed Rate (₹) *
                      </label>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <span style={{ fontSize: '13px', fontWeight: 600, color: '#6B7280' }}>₹</span>
                        <input
                          type="number"
                          min={0}
                          value={item.negotiatedUnitPrice || ''}
                          placeholder="0"
                          onChange={(e) => handleNegotiatedPriceChange(idx, Number(e.target.value))}
                          style={{
                            width: '120px',
                            padding: '4px 8px',
                            border: item.negotiatedUnitPrice <= 0 ? '2px solid #F59E0B' : '1px solid #D1D5DB',
                            borderRadius: '4px',
                            fontWeight: 700,
                            fontSize: '13px',
                            backgroundColor: item.negotiatedUnitPrice <= 0 ? '#FFFBEB' : '#FFFFFF'
                          }}
                        />
                      </div>
                    </div>
                  ) : (
                    <PricingSelector
                      item={item}
                      onSelect={(tier) => handleSelectTier(idx, tier)}
                      onCustomChange={(value) => handleNegotiatedPriceChange(idx, value)}
                    />
                  )}
                  <div style={{ display: 'none' }}>

                    <label style={{ fontSize: '11px', fontWeight: 600, color: '#4B5563', display: 'block', marginBottom: '3px' }}>

                      Tier Selector (Quick Pick)

                    </label>

                    {false ? (
                      <div style={{ display: 'inline-flex', alignItems: 'center', height: '28px', padding: '0 8px', borderRadius: '4px', backgroundColor: '#FEF3C7', border: '1px solid #FCD34D', fontSize: '11.5px', fontWeight: 600, color: '#92400E' }}>
                        Custom Agreed Rate Required
                      </div>
                    ) : (
                      <div style={{ display: 'inline-flex', borderRadius: '4px', border: '1px solid #D1D5DB', overflow: 'hidden' }}>

                      <button 

                        type="button"

                        onClick={() => handleSelectTier(idx, 'MIN')}

                        style={{

                          padding: '4px 8px',

                          fontSize: '11.5px',

                          fontWeight: 600,

                          backgroundColor: item.selectedTier === 'MIN' ? '#D97706' : '#FFFFFF',

                          color: item.selectedTier === 'MIN' ? '#FFFFFF' : '#4B5563',

                          borderRight: '1px solid #D1D5DB'

                        }}

                      >

                        Min ({formatINR(item.minPrice)})

                      </button>

                      <button 

                        type="button"

                        onClick={() => handleSelectTier(idx, 'DEFAULT')}

                        style={{

                          padding: '4px 8px',

                          fontSize: '11.5px',

                          fontWeight: 600,

                          backgroundColor: item.selectedTier === 'DEFAULT' ? '#171717' : '#FFFFFF',

                          color: item.selectedTier === 'DEFAULT' ? '#FFFFFF' : '#4B5563',

                          borderRight: '1px solid #D1D5DB'

                        }}

                      >

                        Default ({formatINR(item.defaultPrice)})

                      </button>

                      <button 

                        type="button"

                        onClick={() => handleSelectTier(idx, 'MAX')}

                        style={{

                          padding: '4px 8px',

                          fontSize: '11.5px',

                          fontWeight: 600,

                          backgroundColor: item.selectedTier === 'MAX' ? '#16A34A' : '#FFFFFF',

                          color: item.selectedTier === 'MAX' ? '#FFFFFF' : '#4B5563'

                        }}

                      >

                        Max ({formatINR(item.maxPrice)})

                      </button>

                    </div>
                    )}

                  </div>



                  {/* Negotiated Unit Price */}
                  <div style={{ display: 'none' }}>

                    <label style={{ fontSize: '11px', fontWeight: 600, color: '#171717', display: 'block', marginBottom: '3px' }}>

                      Negotiated Unit Price (₹) *

                    </label>

                    <input 

                      type="number"

                      value={item.negotiatedUnitPrice === 0 && item.defaultPrice === 0 && item.minPrice === 0 ? '' : item.negotiatedUnitPrice}

                      placeholder={item.defaultPrice === 0 && item.minPrice === 0 ? 'Enter agreed rate' : '0'}

                      onChange={(e) => handleNegotiatedPriceChange(idx, Number(e.target.value))}

                      style={{

                        width: '100%',

                        padding: '4px 8px',

                        border: item.isBelowMinWarning 
                          ? '1px solid #DC2626' 
                          : (item.defaultPrice === 0 && item.minPrice === 0 && item.negotiatedUnitPrice <= 0)
                            ? '2px solid #F59E0B'
                            : '1px solid #D1D5DB',

                        borderRadius: '4px',

                        fontWeight: 700,

                        fontSize: '13px',

                        backgroundColor: (item.defaultPrice === 0 && item.minPrice === 0 && item.negotiatedUnitPrice <= 0) ? '#FFFBEB' : '#FFFFFF'

                      }}

                    />

                  </div>



                  {/* Quantity & Unit */}

                  <div>

                    <label style={{ fontSize: '11px', fontWeight: 600, color: '#4B5563', display: 'block', marginBottom: '3px' }}>

                      Qty ({item.billingUnit})

                    </label>

                    <input 

                      type="number"

                      min={1}

                      value={item.quantity}

                      onChange={(e) => handleQuantityChange(idx, Number(e.target.value))}

                      style={{ width: '100%', padding: '4px 8px', border: '1px solid #D1D5DB', borderRadius: '4px', fontSize: '13px', backgroundColor: '#FFFFFF' }}

                    />

                  </div>



                  {/* Item Discount */}

                  <div>

                    <label style={{ fontSize: '11px', fontWeight: 600, color: '#4B5563', display: 'block', marginBottom: '3px' }}>

                      Item Discount (₹)

                    </label>

                    <input 

                      type="number"

                      value={item.itemDiscountValue}

                      onChange={(e) => handleItemDiscountChange(idx, 'fixed', Number(e.target.value))}

                      style={{ width: '100%', padding: '4px 8px', border: '1px solid #D1D5DB', borderRadius: '4px', fontSize: '13px', backgroundColor: '#FFFFFF' }}

                    />

                  </div>



                  {/* Line Total */}

                  <div style={{ textAlign: 'right' }}>

                    <span style={{ fontSize: '11px', color: '#737373' }}>Taxable: {formatINR(item.taxableAmount)}</span>

                    <div style={{ fontSize: '15px', fontWeight: 700, color: '#171717' }}>

                      {formatINR(item.lineTotal)}

                    </div>

                  </div>

                </div>



                {/* Below Min Warning Banner */}

                {item.isBelowMinWarning && (

                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#DC2626', fontSize: '12px', fontWeight: 500 }}>

                    <AlertTriangle size={15} />

                    <span>

                      Negotiated rate ({formatINR(item.negotiatedUnitPrice)}) is below the minimum selling price of {formatINR(item.minPrice)}. Manager authorization will be flagged.

                    </span>

                  </div>

                )}

                {/* Custom Rate Required Warning Banner */}
                {item.defaultPrice === 0 && item.minPrice === 0 && item.negotiatedUnitPrice <= 0 && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#B45309', backgroundColor: '#FFFBEB', padding: '6px 10px', borderRadius: '4px', border: '1px solid #FDE68A', fontSize: '12px', fontWeight: 500 }}>
                    <AlertTriangle size={15} />
                    <span>
                      Custom rate required: Please enter an agreed price greater than ₹0 for {item.serviceName}.
                    </span>
                  </div>
                )}

              </div>

            ))}

          </div>



          {/* Step 3 Totals Summary with Discount Row */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', borderTop: '1px solid #E5E7EB', paddingTop: '1rem', marginTop: '1rem' }}>
            <div style={{ width: '350px', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>Taxable Subtotal:</span>
                <span style={{ fontWeight: 600 }}>{formatINR(linesTaxableSum)}</span>
              </div>

              {/* Discount Control Row */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                <span style={{ color: '#374151' }}>Discount:</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <select
                    value={documentDiscountType}
                    onChange={(e) => {
                      const nextType = e.target.value as '' | 'percentage' | 'fixed';
                      setDocumentDiscountType(nextType);
                      if (!nextType) setDocumentDiscountValue(0);
                    }}
                    style={{
                      padding: '3px 6px',
                      fontSize: '12px',
                      border: '1px solid #D1D5DB',
                      borderRadius: '4px',
                      backgroundColor: '#FFFFFF',
                      color: '#171717'
                    }}
                  >
                    <option value="">- Select Type -</option>
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed Amount (₹)</option>
                  </select>

                  {documentDiscountType !== '' && (
                    <>
                      <input
                        type="number"
                        min={0}
                        max={documentDiscountType === 'percentage' ? 100 : linesTaxableSum}
                        placeholder={documentDiscountType === 'percentage' ? '%' : '₹'}
                        value={documentDiscountValue === 0 ? '' : documentDiscountValue}
                        onChange={(e) => {
                          const raw = e.target.value;
                          const val = raw === '' ? 0 : Number(raw);
                          setDocumentDiscountValue(val < 0 ? 0 : val);
                        }}
                        style={{
                          width: '75px',
                          padding: '3px 6px',
                          fontSize: '12px',
                          border: discountError ? '1px solid #DC2626' : '1px solid #D1D5DB',
                          borderRadius: '4px',
                          textAlign: 'right',
                          backgroundColor: '#FFFFFF'
                        }}
                      />
                      <button
                        type="button"
                        title="Reset discount"
                        onClick={() => {
                          setDocumentDiscountType('');
                          setDocumentDiscountValue(0);
                        }}
                        style={{
                          padding: '2px 6px',
                          fontSize: '11px',
                          color: '#6B7280',
                          border: '1px solid #E5E7EB',
                          borderRadius: '4px',
                          background: '#F9FAFB',
                          cursor: 'pointer'
                        }}
                      >
                        ✕
                      </button>
                    </>
                  )}
                </div>
              </div>

              {discountError && (
                <div style={{ fontSize: '11.5px', color: '#DC2626', textAlign: 'right' }}>
                  {discountError}
                </div>
              )}

              {documentDiscountAmount > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#DC2626' }}>
                  <span>Discount Amount:</span>
                  <span style={{ fontWeight: 600 }}>- {formatINR(documentDiscountAmount)}</span>
                </div>
              )}

              {/* Apply GST Toggle Row */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                <span style={{ color: '#374151' }}>Apply GST:</span>
                <div style={{ display: 'flex', gap: '4px' }}>
                  <button
                    type="button"
                    onClick={() => setApplyGst(true)}
                    style={{
                      padding: '3px 8px',
                      fontSize: '12px',
                      fontWeight: 600,
                      borderRadius: '4px',
                      border: applyGst ? '1px solid #16A34A' : '1px solid #D1D5DB',
                      backgroundColor: applyGst ? '#DCFCE7' : '#FFFFFF',
                      color: applyGst ? '#15803D' : '#6B7280',
                      cursor: 'pointer'
                    }}
                  >
                    Yes (18%)
                  </button>
                  <button
                    type="button"
                    onClick={() => setApplyGst(false)}
                    style={{
                      padding: '3px 8px',
                      fontSize: '12px',
                      fontWeight: 600,
                      borderRadius: '4px',
                      border: !applyGst ? '1px solid #4B5563' : '1px solid #D1D5DB',
                      backgroundColor: !applyGst ? '#F3F4F6' : '#FFFFFF',
                      color: !applyGst ? '#1F2937' : '#6B7280',
                      cursor: 'pointer'
                    }}
                  >
                    No (0%)
                  </button>
                </div>
              </div>

              {applyGst && (
                !isInterState ? (
                  <>
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#4B5563' }}>
                      <span>CGST (9%):</span>
                      <span>{formatINR(cgstAmount)}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#4B5563' }}>
                      <span>SGST (9%):</span>
                      <span>{formatINR(sgstAmount)}</span>
                    </div>
                  </>
                ) : (
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#2563EB' }}>
                    <span>IGST (18%):</span>
                    <span>{formatINR(igstAmount)}</span>
                  </div>
                )
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '2px solid #171717', paddingTop: '6px', marginTop: '4px' }}>
                <span style={{ fontWeight: 800 }}>Total Payable:</span>
                <span style={{ fontWeight: 800, fontSize: '16px' }}>{formatINR(grandTotal)}</span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '1rem' }}>

            <button 

              onClick={() => setStep(2)}

              style={{ padding: '0.5rem 1rem', border: '1px solid #E5E7EB', borderRadius: '6px', background: '#FFFFFF' }}

            >

              ← Back to Details

            </button>

            <button 

              onClick={() => setStep(4)}

              style={{ padding: '0.5rem 1.25rem', background: '#171717', color: '#FFFFFF', borderRadius: '6px', fontWeight: 600 }}

            >

              Next: Discounts & GST →

            </button>

          </div>

        </div>

      )}



      {/* SECTION 4: Discounts and GST Calculations */}

      {step === 4 && (

        <div style={{

          backgroundColor: '#FFFFFF',

          border: '1px solid #E5E7EB',

          borderRadius: '8px',

          padding: '1.5rem',

          display: 'flex',

          flexDirection: 'column',

          gap: '1.25rem'

        }}>

          <h2 style={{ fontSize: '15px', fontWeight: 700, color: '#171717' }}>Document Discounts & GST Computation</h2>



          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>

            {/* Discount Form */}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', borderRight: '1px solid #E5E7EB', paddingRight: '1.5rem' }}>

              <span style={{ fontSize: '13px', fontWeight: 600, color: '#171717' }}>Overall Document Discount</span>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '8px' }}>
                <label style={{ fontSize: '12px', fontWeight: 600, color: '#4B5563' }}>Discount Type</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <select
                    value={documentDiscountType}
                    onChange={(e) => {
                      const nextType = e.target.value as '' | 'percentage' | 'fixed';
                      setDocumentDiscountType(nextType);
                      if (!nextType) setDocumentDiscountValue(0);
                    }}
                    style={{
                      padding: '0.5rem',
                      fontSize: '13px',
                      border: '1px solid #D1D5DB',
                      borderRadius: '4px',
                      backgroundColor: '#FFFFFF',
                      color: '#171717',
                      flex: 1
                    }}
                  >
                    <option value="">- Select Type -</option>
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed Amount (₹)</option>
                  </select>

                  {documentDiscountType !== '' && (
                    <button
                      type="button"
                      onClick={() => {
                        setDocumentDiscountType('');
                        setDocumentDiscountValue(0);
                      }}
                      style={{
                        padding: '0.5rem 0.75rem',
                        fontSize: '12px',
                        color: '#6B7280',
                        border: '1px solid #E5E7EB',
                        borderRadius: '4px',
                        background: '#F9FAFB',
                        cursor: 'pointer'
                      }}
                    >
                      Reset
                    </button>
                  )}
                </div>
              </div>

              {documentDiscountType !== '' && (
                <div style={{ marginTop: '8px', marginBottom: '12px' }}>
                  <label style={{ fontSize: '12px', fontWeight: 600, color: '#4B5563' }}>
                    Discount Value {documentDiscountType === 'percentage' ? '(%)' : '(₹)'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={documentDiscountType === 'percentage' ? 100 : linesTaxableSum}
                    placeholder={documentDiscountType === 'percentage' ? '0 - 100' : '₹ Amount'}
                    value={documentDiscountValue === 0 ? '' : documentDiscountValue}
                    onChange={(e) => {
                      const raw = e.target.value;
                      const val = raw === '' ? 0 : Number(raw);
                      setDocumentDiscountValue(val < 0 ? 0 : val);
                    }}
                    style={{
                      width: '100%',
                      padding: '0.5rem',
                      border: discountError ? '1px solid #DC2626' : '1px solid #E5E7EB',
                      borderRadius: '4px',
                      marginTop: '4px'
                    }}
                  />
                  {discountError && (
                    <div style={{ fontSize: '11.5px', color: '#DC2626', marginTop: '4px' }}>
                      {discountError}
                    </div>
                  )}
                </div>
              )}

              <div style={{ padding: '0.75rem', backgroundColor: '#F9FAFB', borderRadius: '6px', fontSize: '12.5px', color: '#4B5563' }}>

                <strong>GST Rules Engine:</strong>

                <p style={{ marginTop: '2px' }}>

                  Company Registered State: <strong>Maharashtra (27)</strong>.<br />

                  Client Place of Supply: <strong>{selectedClient?.placeOfSupply || 'Maharashtra (27)'}</strong>.<br />

                  {!applyGst ? (

                    <span style={{ color: '#6B7280', fontWeight: 600 }}>• Applied Tax: GST Disabled (GST-Free / Zero Tax)</span>

                  ) : isInterState ? (

                    <span style={{ color: '#2563EB', fontWeight: 600 }}>• Applied Tax: IGST @ 18% (Inter-State Trade)</span>

                  ) : (

                    <span style={{ color: '#15803D', fontWeight: 600 }}>• Applied Tax: CGST 9% + SGST 9% (Intra-State Trade)</span>

                  )}

                </p>

                <div style={{ marginTop: '8px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid #E5E7EB', paddingTop: '6px' }}>
                  <span style={{ fontWeight: 600 }}>Apply GST to Quotation:</span>
                  <div style={{ display: 'flex', gap: '4px' }}>
                    <button
                      type="button"
                      onClick={() => setApplyGst(true)}
                      style={{
                        padding: '3px 8px',
                        fontSize: '12px',
                        fontWeight: 600,
                        borderRadius: '4px',
                        border: applyGst ? '1px solid #16A34A' : '1px solid #D1D5DB',
                        backgroundColor: applyGst ? '#DCFCE7' : '#FFFFFF',
                        color: applyGst ? '#15803D' : '#6B7280',
                        cursor: 'pointer'
                      }}
                    >
                      Yes (18%)
                    </button>
                    <button
                      type="button"
                      onClick={() => setApplyGst(false)}
                      style={{
                        padding: '3px 8px',
                        fontSize: '12px',
                        fontWeight: 600,
                        borderRadius: '4px',
                        border: !applyGst ? '1px solid #4B5563' : '1px solid #D1D5DB',
                        backgroundColor: !applyGst ? '#F3F4F6' : '#FFFFFF',
                        color: !applyGst ? '#1F2937' : '#6B7280',
                        cursor: 'pointer'
                      }}
                    >
                      No (0%)
                    </button>
                  </div>
                </div>

              </div>

            </div>



            {/* Live Financial Breakdown Summary */}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', justifyContent: 'center' }}>

              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #F3F4F6' }}>

                <span style={{ color: '#737373' }}>Gross Subtotal:</span>

                <span style={{ fontWeight: 600 }}>{formatINR(totalLineSubtotal)}</span>

              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #F3F4F6' }}>

                <span style={{ color: '#737373' }}>Item Discounts:</span>

                <span style={{ color: '#DC2626' }}>− {formatINR(totalItemDiscount)}</span>

              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #F3F4F6' }}>

                <span style={{ color: '#737373' }}>Document Discount:</span>

                <span style={{ color: '#DC2626' }}>− {formatINR(documentDiscountAmount)}</span>

              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '2px solid #E5E7EB', fontWeight: 700 }}>

                <span>Taxable Amount (Base):</span>

                <span>{formatINR(totalTaxableAmount)}</span>

              </div>



              {applyGst && (
                !isInterState ? (

                  <>

                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', fontSize: '12.5px', color: '#4B5563' }}>

                      <span>CGST (9%):</span>

                      <span>{formatINR(cgstAmount)}</span>

                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', fontSize: '12.5px', color: '#4B5563' }}>

                      <span>SGST (9%):</span>

                      <span>{formatINR(sgstAmount)}</span>

                    </div>

                  </>

                ) : (

                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', fontSize: '12.5px', color: '#2563EB' }}>

                    <span>IGST (18%):</span>

                    <span>{formatINR(igstAmount)}</span>

                  </div>

                )
              )}



              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderTop: '2px solid #171717', marginTop: '8px' }}>

                <span style={{ fontSize: '16px', fontWeight: 800 }}>Grand Total Payable:</span>

                <span style={{ fontSize: '20px', fontWeight: 800, color: '#171717' }}>{formatINR(grandTotal)}</span>

              </div>

              <span style={{ fontSize: '11px', color: '#737373', textAlign: 'right' }}>

                {numberToWordsINR(grandTotal)}

              </span>

            </div>

          </div>



          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '1rem' }}>

            <button 

              onClick={() => setStep(3)}

              style={{ padding: '0.5rem 1rem', border: '1px solid #E5E7EB', borderRadius: '6px', background: '#FFFFFF' }}

            >

              ← Back to Pricing

            </button>

            <button 

              onClick={() => setStep(5)}

              style={{ padding: '0.5rem 1.25rem', background: '#171717', color: '#FFFFFF', borderRadius: '6px', fontWeight: 600 }}

            >

              Next: Review Terms & A4 Preview →

            </button>

          </div>

        </div>

      )}



      {/* SECTION 5: Terms & Client-Facing A4 Preview */}

      {step === 5 && (

        <div className="step-container" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

          {/* Terms Editor Card */}

          <div className="no-print" style={{

            backgroundColor: '#FFFFFF',

            border: '1px solid #E5E7EB',

            borderRadius: '8px',

            padding: '1.5rem',

            display: 'flex',

            flexDirection: 'column',

            gap: '1rem'

          }}>

            <h2 style={{ fontSize: '15px', fontWeight: 700, color: '#171717' }}>Terms & Sign-Off Conditions</h2>

            

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>

              <div>

                <label style={{ fontSize: '12px', fontWeight: 600, color: '#4B5563' }}>Payment Terms</label>

                <select 

                  value={paymentTerms}

                  onChange={(e) => setPaymentTerms(e.target.value)}

                  style={{ width: '100%', padding: '0.5rem', border: '1px solid #E5E7EB', borderRadius: '4px', marginTop: '4px' }}

                >

                  <option>100% Advance</option>

                  <option>50% Advance + 50% Before Delivery</option>

                  <option>50% Advance + 50% After Delivery</option>

                  <option>30% Advance + 70% After Delivery</option>

                  <option>Custom Terms</option>

                </select>

              </div>

              <div>

                <label style={{ fontSize: '12px', fontWeight: 600, color: '#4B5563' }}>Delivery Timeline</label>

                <input 

                  type="text" 

                  value={deliveryTimeline}

                  onChange={(e) => setDeliveryTimeline(e.target.value)}

                  style={{ width: '100%', padding: '0.5rem', border: '1px solid #E5E7EB', borderRadius: '4px', marginTop: '4px' }}

                />

              </div>

            </div>



            <div>

              <label style={{ fontSize: '12px', fontWeight: 600, color: '#4B5563' }}>Terms and Conditions</label>

              <textarea 

                rows={3}

                value={termsAndConditions}

                onChange={(e) => setTermsAndConditions(e.target.value)}

                style={{ width: '100%', padding: '0.5rem', border: '1px solid #E5E7EB', borderRadius: '4px', marginTop: '4px', fontSize: '12px' }}

              />

            </div>

          </div>



          {/* Client-Facing Print-Ready A4 Document Preview with Letterhead */}

          <LetterheadLayout>

            {/* Document Header & Reference */}

            <div className="print-avoid-break" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1.5px solid #171717', paddingBottom: '0.85rem' }}>

              <div>

                <span style={{ fontSize: '18px', fontWeight: 800, color: '#171717', letterSpacing: '0.04em' }}>

                  COMMERCIAL ESTIMATE / QUOTATION

                </span>

                <div style={{ fontSize: '13.5px', fontWeight: 700, marginTop: '3px', fontFamily: 'monospace', color: '#2563EB' }}>

                  {quotationNumber}

                </div>

              </div>

              <div style={{ textAlign: 'right', fontSize: '12px', color: '#4B5563', lineHeight: '1.5' }}>

                <div>Date: <strong style={{ color: '#171717' }}>{formatDate(quotationDate)}</strong></div>

                <div>Valid Until: <strong style={{ color: '#171717' }}>{formatDate(validUntilDate)}</strong></div>

                <div style={{ fontSize: '11px', color: '#737373' }}>Validity: {validityDays} Days</div>

              </div>

            </div>



            {/* Bill To */}

            <div className="print-avoid-break" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', fontSize: '13px' }}>

              <div>

                <span style={{ fontSize: '11px', fontWeight: 700, color: '#737373', textTransform: 'uppercase' }}>Quotation Prepared For:</span>

                <div style={{ fontSize: '15px', fontWeight: 700, color: '#171717', marginTop: '2px' }}>

                  {selectedClient?.legalEntityName || clientSearchTerm || 'Client Entity'}

                </div>

                {selectedClientBrand && selectedClientBrand !== (selectedClient?.legalEntityName || clientSearchTerm) ? (
                  <div style={{ color: '#4B5563' }}>Brand: {selectedClientBrand}</div>
                ) : null}

                {selectedClientAddress ? (
                  <div style={{ color: '#4B5563', whiteSpace: 'pre-line' }}>{selectedClientAddress}</div>
                ) : null}

                {selectedClientPhone ? (
                  <div style={{ color: '#4B5563' }}>Contact: {selectedClientPhone}</div>
                ) : null}

                {selectedClient?.gstin && selectedClient.gstin.toLowerCase() !== 'unregistered' ? (
                  <div style={{ color: '#4B5563' }}>GSTIN: <strong>{selectedClient.gstin}</strong></div>
                ) : null}

              </div>

              <div>

                <span style={{ fontSize: '11px', fontWeight: 700, color: '#737373', textTransform: 'uppercase' }}>Project Reference:</span>

                <div style={{ fontSize: '14px', fontWeight: 700, color: '#171717', marginTop: '2px' }}>{projectTitle}</div>

                <div style={{ color: '#4B5563', marginTop: '4px' }}>Sales Lead: {salesExecutive}</div>

                <div style={{ color: '#4B5563' }}>Payment Terms: {paymentTerms}</div>

              </div>

            </div>



            {/* Deliverables Table */}

            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px', textAlign: 'left' }}>

              <thead>

                <tr style={{ backgroundColor: '#F9FAFB', borderTop: '1px solid #171717', borderBottom: '1px solid #171717' }}>

                  <th style={{ padding: '8px' }}>#</th>

                  <th style={{ padding: '8px' }}>Description of Service</th>

                  <th style={{ padding: '8px' }}>SAC</th>

                  <th style={{ padding: '8px', textAlign: 'center' }}>Qty</th>

                  <th style={{ padding: '8px', textAlign: 'right' }}>Rate (₹)</th>

                  <th style={{ padding: '8px', textAlign: 'right' }}>Discount</th>

                  <th style={{ padding: '8px', textAlign: 'right' }}>Amount (₹)</th>

                </tr>

              </thead>

              <tbody>

                {lineItems.map((item, idx) => (

                  <tr key={item.id} style={{ borderBottom: '1px solid #E5E7EB' }}>

                    <td style={{ padding: '8px', color: '#737373' }}>{idx + 1}</td>

                    <td style={{ padding: '8px' }}>

                      <div style={{ fontWeight: 600 }}>{item.serviceName}</div>

                      <div style={{ fontSize: '11.5px', color: '#737373' }}>{item.description}</div>

                    </td>

                    <td style={{ padding: '8px', fontFamily: 'monospace' }}>{item.sacCode}</td>

                    <td style={{ padding: '8px', textAlign: 'center' }}>{item.quantity} {item.billingUnit}</td>

                    <td style={{ padding: '8px', textAlign: 'right' }}>{formatINR(item.negotiatedUnitPrice)}</td>

                    <td style={{ padding: '8px', textAlign: 'right', color: item.itemDiscountAmount > 0 ? '#DC2626' : '#737373' }}>

                      {item.itemDiscountAmount > 0 ? `−${formatINR(item.itemDiscountAmount)}` : '—'}

                    </td>

                    <td style={{ padding: '8px', textAlign: 'right', fontWeight: 600 }}>

                      {formatINR(item.taxableAmount)}

                    </td>

                  </tr>

                ))}

              </tbody>

            </table>



            {/* Totals Section */}

            <div className="print-avoid-break" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>

              <div style={{ maxWidth: '420px', fontSize: '12px', color: '#4B5563' }}>

                <span style={{ fontWeight: 700, textTransform: 'uppercase', color: '#171717' }}>Terms & Exclusions:</span>

                <p style={{ marginTop: '2px', whiteSpace: 'pre-line' }}>{termsAndConditions}</p>

                <div style={{ marginTop: '6px' }}><strong>Exclusions:</strong> {exclusions}</div>

              </div>



              <div style={{ width: '280px', display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '13px' }}>

                <div style={{ display: 'flex', justifyContent: 'space-between' }}>

                  <span>Taxable Subtotal:</span>

                  <span style={{ fontWeight: 600 }}>{formatINR(documentDiscountAmount > 0 ? linesTaxableSum : totalTaxableAmount)}</span>

                </div>

                {documentDiscountAmount > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#DC2626' }}>
                    <span>Discount Amount:</span>
                    <span style={{ fontWeight: 600 }}>- {formatINR(documentDiscountAmount)}</span>
                  </div>
                )}

                {applyGst && (
                  !isInterState ? (

                    <>

                      <div style={{ display: 'flex', justifyContent: 'space-between', color: '#4B5563' }}>

                        <span>CGST (9%):</span>

                        <span>{formatINR(cgstAmount)}</span>

                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', color: '#4B5563' }}>

                        <span>SGST (9%):</span>

                        <span>{formatINR(sgstAmount)}</span>

                      </div>

                    </>

                  ) : (

                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#2563EB' }}>

                      <span>IGST (18%):</span>

                      <span>{formatINR(igstAmount)}</span>

                    </div>

                  )
                )}

                <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '2px solid #171717', paddingTop: '6px', marginTop: '4px' }}>

                  <span style={{ fontWeight: 800 }}>Total Payable:</span>

                  <span style={{ fontWeight: 800, fontSize: '16px' }}>{formatINR(grandTotal)}</span>

                </div>

              </div>

            </div>

          </LetterheadLayout>



          {/* Stepper Navigation */}

          <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', marginTop: '1rem' }}>

            <button 

              onClick={() => setStep(4)}

              style={{ padding: '0.5rem 1rem', border: '1px solid #E5E7EB', borderRadius: '6px', background: '#FFFFFF' }}

            >

              ← Back to Discounts

            </button>

            <div style={{ display: 'flex', gap: '0.75rem' }}>

              <button 

                onClick={() => window.print()}

                style={{ padding: '0.5rem 1rem', border: '1px solid #E5E7EB', borderRadius: '6px', background: '#FFFFFF', display: 'flex', alignItems: 'center', gap: '4px' }}

              >

                <Printer size={14} />

                <span>Print Document</span>

              </button>

              <button 

                onClick={() => handleSaveQuotation('Sent')}

                style={{ padding: '0.5rem 1.5rem', background: '#171717', color: '#FFFFFF', borderRadius: '6px', fontWeight: 700 }}

              >

                Finalize & Save Quotation

              </button>

            </div>

          </div>

        </div>

      )}



      {/* Add Client Modal */}

      <Modal

        isOpen={showAddClientModal}

        onClose={() => setShowAddClientModal(false)}

        title="Add Client Entity"

        subtitle="Data will be automatically preserved in this quotation."

      >

        <form onSubmit={handleModalSaveClient} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>

          <div>

            <label style={{ fontSize: '12px', fontWeight: 600 }}>Legal Entity Name *</label>

            <input 

              type="text" 

              required

              placeholder="e.g. Acme Consumer Retail LLP"

              value={modalClientName}

              onChange={(e) => setModalClientName(e.target.value)}

              style={{ width: '100%', padding: '0.5rem', border: '1px solid #E5E7EB', borderRadius: '4px', marginTop: '4px' }}

            />

          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>

            <div>

              <label style={{ fontSize: '12px', fontWeight: 600 }}>Brand Name</label>

              <input 

                type="text" 

                placeholder="Acme"

                value={modalBrand}

                onChange={(e) => setModalBrand(e.target.value)}

                style={{ width: '100%', padding: '0.5rem', border: '1px solid #E5E7EB', borderRadius: '4px', marginTop: '4px' }}

              />

            </div>

            <div>

              <label style={{ fontSize: '12px', fontWeight: 600 }}>Contact Person</label>

              <input 

                type="text" 

                placeholder="Ramesh Pillai"

                value={modalContact}

                onChange={(e) => setModalContact(e.target.value)}

                style={{ width: '100%', padding: '0.5rem', border: '1px solid #E5E7EB', borderRadius: '4px', marginTop: '4px' }}

              />

            </div>

          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>

            <div>

              <label style={{ fontSize: '12px', fontWeight: 600 }}>Mobile Phone</label>

              <input 

                type="text" 

                placeholder="+91 98200 00000"

                value={modalMobile}

                onChange={(e) => setModalMobile(e.target.value)}

                style={{ width: '100%', padding: '0.5rem', border: '1px solid #E5E7EB', borderRadius: '4px', marginTop: '4px' }}

              />

            </div>

            <div>

              <label style={{ fontSize: '12px', fontWeight: 600 }}>State (Place of Supply)</label>

              <select 

                value={modalState}

                onChange={(e) => setModalState(e.target.value)}

                style={{ width: '100%', padding: '0.5rem', border: '1px solid #E5E7EB', borderRadius: '4px', marginTop: '4px' }}

              >

                <option value="Maharashtra">Maharashtra (27 - Intra-State)</option>

                <option value="Karnataka">Karnataka (29 - Inter-State)</option>

                <option value="Gujarat">Gujarat (24 - Inter-State)</option>

                <option value="Delhi">Delhi (07 - Inter-State)</option>

              </select>

            </div>

          </div>

          <div>

            <label style={{ fontSize: '12px', fontWeight: 600 }}>Registered Address (Optional - leave blank if none)</label>

            <textarea 

              rows={2}

              placeholder="Enter client address if available (otherwise leave blank)"

              value={modalAddress}

              onChange={(e) => setModalAddress(e.target.value)}

              style={{ width: '100%', padding: '0.5rem', border: '1px solid #E5E7EB', borderRadius: '4px', marginTop: '4px', resize: 'vertical' }}

            />

          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>

            <div>

              <label style={{ fontSize: '12px', fontWeight: 600 }}>City (Optional)</label>

              <input 

                type="text" 

                placeholder="Kolhapur / Mumbai"

                value={modalCity}

                onChange={(e) => setModalCity(e.target.value)}

                style={{ width: '100%', padding: '0.5rem', border: '1px solid #E5E7EB', borderRadius: '4px', marginTop: '4px' }}

              />

            </div>

            <div>

              <label style={{ fontSize: '12px', fontWeight: 600 }}>GSTIN (Optional)</label>

              <input 

                type="text" 

                maxLength={15}

                placeholder="27AABCA1234M1Z5"

                value={modalGstin}

                onChange={(e) => setModalGstin(e.target.value.toUpperCase())}

                style={{ width: '100%', padding: '0.5rem', border: '1px solid #E5E7EB', borderRadius: '4px', marginTop: '4px' }}

              />

            </div>

          </div>

          <div>

            <label style={{ fontSize: '12px', fontWeight: 600 }}>Billing Email (Optional)</label>

            <input 

              type="email" 

              placeholder="billing@client.com"

              value={modalEmail}

              onChange={(e) => setModalEmail(e.target.value)}

              style={{ width: '100%', padding: '0.5rem', border: '1px solid #E5E7EB', borderRadius: '4px', marginTop: '4px' }}

            />

          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1rem' }}>

            <button 

              type="button" 

              onClick={() => setShowAddClientModal(false)}

              style={{ padding: '0.5rem 1rem', border: '1px solid #E5E7EB', borderRadius: '4px', background: '#FFFFFF' }}

            >

              Cancel

            </button>

            <button 

              type="submit" 

              style={{ padding: '0.5rem 1.25rem', background: '#171717', color: '#FFFFFF', borderRadius: '4px', fontWeight: 600 }}

            >

              Add & Select Client

            </button>

          </div>

        </form>

      </Modal>

    </div>

  );

}
