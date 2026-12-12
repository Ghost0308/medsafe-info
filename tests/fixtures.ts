// Trimmed-down openFDA label records. The text is short excerpts in the style of
// real FDA labels (US government works), enough to exercise the scanners.

export const warfarinLabel = {
	set_id: '0cbce382-9c88-4f58-ae0f-532a841e8f95',
	effective_time: '20250617',
	openfda: {
		brand_name: ['Warfarin Sodium'],
		generic_name: ['WARFARIN SODIUM'],
		substance_name: ['WARFARIN SODIUM'],
		product_type: ['HUMAN PRESCRIPTION DRUG']
	},
	boxed_warning: ['WARNING: BLEEDING RISK. Warfarin sodium can cause major or fatal bleeding.'],
	warnings_and_cautions: ['5.1 Hemorrhage. Warfarin sodium can cause major or fatal bleeding.'],
	drug_interactions: [
		'7.4 Antiplatelet agents, nonsteroidal anti-inflammatory agents, serotonin reuptake inhibitors. Examples include ibuprofen and naproxen. Coadministration increases the risk of bleeding.'
	],
	adverse_reactions: ['Fatal or nonfatal hemorrhage from any tissue or organ.']
};

export const ibuprofenOtcLabel = {
	set_id: '00653b7c-7099-487e-9a01-e89781c21323',
	effective_time: '20260429',
	openfda: {
		brand_name: ['Ibuprofen Dye Free'],
		generic_name: ['IBUPROFEN'],
		product_type: ['HUMAN OTC DRUG'],
		pharm_class_epc: ['Nonsteroidal Anti-inflammatory Drug [EPC]']
	},
	warnings: [
		'Stomach bleeding warning: The chance is higher if you take a blood thinning (anticoagulant) or steroid drug.'
	],
	do_not_use: ['right before or after heart surgery'],
	ask_doctor_or_pharmacist: ['under a doctor\'s care for any serious condition'],
	stop_use: ['you experience any of the following signs of stomach bleeding']
};

export const ibuprofenRxLabel = {
	set_id: '11111111-2222-3333-4444-555555555555',
	effective_time: '20250214',
	openfda: {
		brand_name: ['IBUPROFEN'],
		generic_name: ['IBUPROFEN'],
		product_type: ['HUMAN PRESCRIPTION DRUG'],
		pharm_class_epc: ['Nonsteroidal Anti-inflammatory Drug [EPC]']
	},
	boxed_warning: ['Cardiovascular thrombotic events.'],
	warnings: ['Gastrointestinal bleeding, ulceration, and perforation.'],
	drug_interactions: ['Anticoagulants: The effects of warfarin and NSAIDs on GI bleeding are synergistic.'],
	contraindications: ['Known hypersensitivity to ibuprofen.']
};

export const simvastatinLabel = {
	set_id: '00896fff-081d-4553-be8c-1999a8a73dda',
	effective_time: '20260226',
	openfda: {
		brand_name: ['SIMVASTATIN'],
		generic_name: ['SIMVASTATIN'],
		product_type: ['HUMAN PRESCRIPTION DRUG'],
		pharm_class_epc: ['HMG-CoA Reductase Inhibitor [EPC]']
	},
	warnings_and_cautions: ['5.1 Myopathy and Rhabdomyolysis.'],
	drug_interactions: [
		'Coumarin Anticoagulants: Obtain INR before simvastatin initiation and monitor INR during simvastatin dosage initiation or adjustment.'
	],
	contraindications: ['Concomitant use of strong CYP3A4 inhibitors.']
};

export const lisinoprilComboLabel = {
	set_id: '00b266d9-ac4a-e931-e063-6294a90a6a0b',
	effective_time: '20261001',
	openfda: {
		brand_name: ['Lisinopril and Hydrochlorothiazide'],
		generic_name: ['LISINOPRIL AND HYDROCHLOROTHIAZIDE TABLETS'],
		product_type: ['HUMAN PRESCRIPTION DRUG'],
		pharm_class_epc: ['Thiazide Diuretic [EPC]']
	},
	warnings_and_cautions: ['Fetal toxicity.'],
	drug_interactions: ['Diuretics, NSAIDs, lithium.']
};

export const lisinoprilLabel = {
	set_id: '22222222-3333-4444-5555-666666666666',
	effective_time: '20230818',
	openfda: {
		brand_name: ['Lisinopril'],
		generic_name: ['LISINOPRIL'],
		product_type: ['HUMAN PRESCRIPTION DRUG']
	},
	boxed_warning: ['WARNING: FETAL TOXICITY'],
	warnings_and_cautions: ['Angioedema and anaphylactoid reactions.'],
	drug_interactions: [
		'Non-Steroidal Anti-Inflammatory Agents Including Selective COX-2 Inhibitors: may result in deterioration of renal function.'
	],
	contraindications: ['History of angioedema.']
};

export function lookup(hit: Record<string, any>) {
	return { hit, openfda: hit.openfda ?? {} };
}
