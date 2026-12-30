export type ColorZone = 'bottom'|'thread'| 'body' | 'sleeves' | 'collar' | 'cuffs' | 'inner';

export type CollarStyleId = 'sports'|'shirt-sports'| 'shirt-point' | 'shirt-spread' | 'shirt-band' | 'polo' | 'mandarin' | 'crew' | 'vneck' | 'zip-polo' | 'hood';
export type SleeveStyleId = 'half' | 'half-tipping' | 'full' | 'full-rib' | 'raglan' | 'sleeveless';
export type ButtonStyleId = '2-button' | '3-button' | 'concealed' | 'contrast';
export type LogoMethodId = 'embroidery' | 'screen-print' | 'dtf' | 'heat-transfer';
export type FitStyleId = 'regular' | 'slim' | 'relaxed' | 'athletic';

export interface FabricShade {
  code: string;
  name: string;
  hex: string;
  family:
    | 'Navies & Blues'
    | 'Teals & Greens'
    | 'Yellows & Golds'
    | 'Oranges & Reds'
    | 'Maroons & Pinks'
    | 'Purples & Violets'
    | 'Browns & Earth'
    | 'Grays & Charcoals'
    | 'Whites & Creams';
}

export const SHADE_FAMILIES: Array<'All' | FabricShade['family']> = [
  'All',
  'Navies & Blues',
  'Teals & Greens',
  'Yellows & Golds',
  'Oranges & Reds',
  'Maroons & Pinks',
  'Purples & Violets',
  'Browns & Earth',
  'Grays & Charcoals',
  'Whites & Creams',
];

// 108 curated corporate & uniform fabric shades (9 families x 12 shades)
export const FABRIC_SHADES: FabricShade[] = [
  // Navies & Blues (12)
  { code: 'WN-101', name: 'Deep Navy', hex: '#0B1F3A', family: 'Navies & Blues' },
  { code: 'WN-102', name: 'Midnight Blue', hex: '#102A4C', family: 'Navies & Blues' },
  { code: 'WN-103', name: 'Classic Navy', hex: '#173A63', family: 'Navies & Blues' },
  { code: 'WN-104', name: 'Admiral Blue', hex: '#1D4478', family: 'Navies & Blues' },
  { code: 'WN-105', name: 'Cobalt Blue', hex: '#004C97', family: 'Navies & Blues' },
  { code: 'WN-106', name: 'Royal Blue', hex: '#1E5AA8', family: 'Navies & Blues' },
  { code: 'WN-107', name: 'Sapphire', hex: '#286EC7', family: 'Navies & Blues' },
  { code: 'WN-108', name: 'Cerulean', hex: '#0077C8', family: 'Navies & Blues' },
  { code: 'WN-109', name: 'Steel Blue', hex: '#4A78A8', family: 'Navies & Blues' },
  { code: 'WN-110', name: 'Corporate Sky', hex: '#6BA6DE', family: 'Navies & Blues' },
  { code: 'WN-111', name: 'Ice Blue', hex: '#A5CBEF', family: 'Navies & Blues' },
  { code: 'WN-112', name: 'Frost Blue', hex: '#D4E6F6', family: 'Navies & Blues' },

  // Teals & Greens (12)
  { code: 'WN-201', name: 'Deep Teal', hex: '#0B4F5C', family: 'Teals & Greens' },
  { code: 'WN-202', name: 'Medical Teal', hex: '#0E6B8A', family: 'Teals & Greens' },
  { code: 'WN-203', name: 'Ocean Cyan', hex: '#0086A8', family: 'Teals & Greens' },
  { code: 'WN-204', name: 'Peacock Blue', hex: '#1497A6', family: 'Teals & Greens' },
  { code: 'WN-205', name: 'Aqua Scrub', hex: '#3FB3BE', family: 'Teals & Greens' },
  { code: 'WN-206', name: 'Seafoam', hex: '#86D0CC', family: 'Teals & Greens' },
  { code: 'WN-207', name: 'Bottle Green', hex: '#133C2D', family: 'Teals & Greens' },
  { code: 'WN-208', name: 'Forest Green', hex: '#1E563F', family: 'Teals & Greens' },
  { code: 'WN-209', name: 'Emerald', hex: '#2D7D5C', family: 'Teals & Greens' },
  { code: 'WN-210', name: 'Kelly Green', hex: '#2E9454', family: 'Teals & Greens' },
  { code: 'WN-211', name: 'Olive Drab', hex: '#556B2F', family: 'Teals & Greens' },
  { code: 'WN-212', name: 'Sage Mist', hex: '#94AE9B', family: 'Teals & Greens' },

  // Yellows & Golds (12)
  { code: 'WN-301', name: 'Hi-Vis Lime', hex: '#D8EC2B', family: 'Yellows & Golds' },
  { code: 'WN-302', name: 'Neon Safety', hex: '#E4F030', family: 'Yellows & Golds' },
  { code: 'WN-303', name: 'Lemon Zing', hex: '#F6E642', family: 'Yellows & Golds' },
  { code: 'WN-304', name: 'Canary Yellow', hex: '#FDE000', family: 'Yellows & Golds' },
  { code: 'WN-305', name: 'Sunburst', hex: '#F7C927', family: 'Yellows & Golds' },
  { code: 'WN-306', name: 'School Gold', hex: '#F4B400', family: 'Yellows & Golds' },
  { code: 'WN-307', name: 'Honey Amber', hex: '#E39D1E', family: 'Yellows & Golds' },
  { code: 'WN-308', name: 'Mustard', hex: '#C78E18', family: 'Yellows & Golds' },
  { code: 'WN-309', name: 'Antique Gold', hex: '#A87C22', family: 'Yellows & Golds' },
  { code: 'WN-310', name: 'Buttercream', hex: '#F6E59D', family: 'Yellows & Golds' },
  { code: 'WN-311', name: 'Champagne', hex: '#EAD498', family: 'Yellows & Golds' },
  { code: 'WN-312', name: 'Warm Sand', hex: '#DEC184', family: 'Yellows & Golds' },

  // Oranges & Reds (12)
  { code: 'WN-401', name: 'Peach Glow', hex: '#F8A97C', family: 'Oranges & Reds' },
  { code: 'WN-402', name: 'Apricot', hex: '#F58E4F', family: 'Oranges & Reds' },
  { code: 'WN-403', name: 'WearNEXT Orange', hex: '#F26522', family: 'Oranges & Reds' },
  { code: 'WN-404', name: 'Flame Orange', hex: '#E8531A', family: 'Oranges & Reds' },
  { code: 'WN-405', name: 'Burnt Orange', hex: '#CC4E1C', family: 'Oranges & Reds' },
  { code: 'WN-406', name: 'Terracotta', hex: '#B44B2F', family: 'Oranges & Reds' },
  { code: 'WN-407', name: 'Coral Red', hex: '#EA5B4F', family: 'Oranges & Reds' },
  { code: 'WN-408', name: 'Tomato Red', hex: '#D6402B', family: 'Oranges & Reds' },
  { code: 'WN-409', name: 'Crimson', hex: '#C0262D', family: 'Oranges & Reds' },
  { code: 'WN-410', name: 'Signal Red', hex: '#A81C22', family: 'Oranges & Reds' },
  { code: 'WN-411', name: 'Brick Red', hex: '#8F2D27', family: 'Oranges & Reds' },
  { code: 'WN-412', name: 'Rust Clay', hex: '#7A3528', family: 'Oranges & Reds' },

  // Maroons & Pinks (12)
  { code: 'WN-501', name: 'Oxblood', hex: '#4A181D', family: 'Maroons & Pinks' },
  { code: 'WN-502', name: 'Deep Maroon', hex: '#5E1E24', family: 'Maroons & Pinks' },
  { code: 'WN-503', name: 'Burgundy', hex: '#732533', family: 'Maroons & Pinks' },
  { code: 'WN-504', name: 'Wine Red', hex: '#862B41', family: 'Maroons & Pinks' },
  { code: 'WN-505', name: 'Berry', hex: '#9D3554', family: 'Maroons & Pinks' },
  { code: 'WN-506', name: 'Raspberry', hex: '#BA3F68', family: 'Maroons & Pinks' },
  { code: 'WN-507', name: 'Magenta Rose', hex: '#CC4E7A', family: 'Maroons & Pinks' },
  { code: 'WN-508', name: 'Hot Coral', hex: '#E16582', family: 'Maroons & Pinks' },
  { code: 'WN-509', name: 'Dusty Rose', hex: '#C98591', family: 'Maroons & Pinks' },
  { code: 'WN-510', name: 'Blush Pink', hex: '#E4A8B4', family: 'Maroons & Pinks' },
  { code: 'WN-511', name: 'Rose Quartz', hex: '#F0C7D0', family: 'Maroons & Pinks' },
  { code: 'WN-512', name: 'Soft Petal', hex: '#F6DEE3', family: 'Maroons & Pinks' },

  // Purples & Violets (12)
  { code: 'WN-601', name: 'Deep Aubergine', hex: '#2F1B3E', family: 'Purples & Violets' },
  { code: 'WN-602', name: 'Royal Plum', hex: '#422657', family: 'Purples & Violets' },
  { code: 'WN-603', name: 'Imperial Purple', hex: '#543072', family: 'Purples & Violets' },
  { code: 'WN-604', name: 'Grape', hex: '#693B8E', family: 'Purples & Violets' },
  { code: 'WN-605', name: 'Amethyst', hex: '#7E4FA6', family: 'Purples & Violets' },
  { code: 'WN-606', name: 'Indigo Dusk', hex: '#3B4275', family: 'Purples & Violets' },
  { code: 'WN-607', name: 'Twilight Blue', hex: '#4C5691', family: 'Purples & Violets' },
  { code: 'WN-608', name: 'Periwinkle', hex: '#6D79B5', family: 'Purples & Violets' },
  { code: 'WN-609', name: 'Iris', hex: '#8A7CC4', family: 'Purples & Violets' },
  { code: 'WN-610', name: 'Wisteria', hex: '#A999D4', family: 'Purples & Violets' },
  { code: 'WN-611', name: 'Lavender', hex: '#C6B9E3', family: 'Purples & Violets' },
  { code: 'WN-612', name: 'Lilac Mist', hex: '#E1DAF2', family: 'Purples & Violets' },

  // Browns & Earth (12)
  { code: 'WN-701', name: 'Espresso', hex: '#2C1E1A', family: 'Browns & Earth' },
  { code: 'WN-702', name: 'Dark Chocolate', hex: '#422B23', family: 'Browns & Earth' },
  { code: 'WN-703', name: 'Walnut', hex: '#593D31', family: 'Browns & Earth' },
  { code: 'WN-704', name: 'Chestnut', hex: '#6E4C3B', family: 'Browns & Earth' },
  { code: 'WN-705', name: 'Mocha', hex: '#7B6558', family: 'Browns & Earth' },
  { code: 'WN-706', name: 'Copper Bark', hex: '#8E5E42', family: 'Browns & Earth' },
  { code: 'WN-707', name: 'Camel Tan', hex: '#B4885A', family: 'Browns & Earth' },
  { code: 'WN-708', name: 'Biscuit', hex: '#C6A073', family: 'Browns & Earth' },
  { code: 'WN-709', name: 'Khaki Uniform', hex: '#B8A482', family: 'Browns & Earth' },
  { code: 'WN-710', name: 'Taupe Stone', hex: '#9D8E80', family: 'Browns & Earth' },
  { code: 'WN-711', name: 'Oatmeal', hex: '#D3C5B0', family: 'Browns & Earth' },
  { code: 'WN-712', name: 'Warm Linen', hex: '#E6DCC9', family: 'Browns & Earth' },

  // Grays & Charcoals (12)
  { code: 'WN-801', name: 'Jet Black', hex: '#141517', family: 'Grays & Charcoals' },
  { code: 'WN-802', name: 'Obsidian', hex: '#212327', family: 'Grays & Charcoals' },
  { code: 'WN-803', name: 'Charcoal', hex: '#32373F', family: 'Grays & Charcoals' },
  { code: 'WN-804', name: 'Graphite', hex: '#434A54', family: 'Grays & Charcoals' },
  { code: 'WN-805', name: 'Slate', hex: '#54616E', family: 'Grays & Charcoals' },
  { code: 'WN-806', name: 'Pewter', hex: '#697480', family: 'Grays & Charcoals' },
  { code: 'WN-807', name: 'Storm Gray', hex: '#7E8792', family: 'Grays & Charcoals' },
  { code: 'WN-808', name: 'Melange Gray', hex: '#949CA6', family: 'Grays & Charcoals' },
  { code: 'WN-809', name: 'Ash Gray', hex: '#ABB2BC', family: 'Grays & Charcoals' },
  { code: 'WN-810', name: 'Silver Mist', hex: '#C2C8D0', family: 'Grays & Charcoals' },
  { code: 'WN-811', name: 'Fog Gray', hex: '#D8DCE2', family: 'Grays & Charcoals' },
  { code: 'WN-812', name: 'Cloud Gray', hex: '#EAECEF', family: 'Grays & Charcoals' },

  // Whites & Creams (12)
  { code: 'WN-901', name: 'Optical White', hex: '#FFFFFF', family: 'Whites & Creams' },
  { code: 'WN-902', name: 'Pure Snow', hex: '#FAFAFC', family: 'Whites & Creams' },
  { code: 'WN-903', name: 'Chalk White', hex: '#F5F6F8', family: 'Whites & Creams' },
  { code: 'WN-904', name: 'Pearl White', hex: '#F0F1F4', family: 'Whites & Creams' },
  { code: 'WN-905', name: 'Ivory', hex: '#F8F6F0', family: 'Whites & Creams' },
  { code: 'WN-906', name: 'Alabaster', hex: '#F3EFE6', family: 'Whites & Creams' },
  { code: 'WN-907', name: 'Cream Silk', hex: '#F0E9DA', family: 'Whites & Creams' },
  { code: 'WN-908', name: 'Antique White', hex: '#ECE4D2', family: 'Whites & Creams' },
  { code: 'WN-909', name: 'Cool Porcelain', hex: '#EDF2F7', family: 'Whites & Creams' },
  { code: 'WN-910', name: 'Mint White', hex: '#ECF5F2', family: 'Whites & Creams' },
  { code: 'WN-911', name: 'Blush Cream', hex: '#F8EFF0', family: 'Whites & Creams' },
  { code: 'WN-912', name: 'Pale Ecru', hex: '#E9E3D5', family: 'Whites & Creams' },
];

export const COLLAR_OPTIONS: Array<{ id: CollarStyleId; label: string; detail: string }> = [
  { id: 'hood', label: 'Zip Hoodie', detail: 'Folded hood and full-length zip' },
  { id:'sports',label:'Sports Collar',detail:'Folded collar with twin contrast stripes' },
  { id:'shirt-sports',label:'Sports Collar',detail:'Folded collar with twin contrast stripes' },
  { id: 'shirt-point', label: 'Point Collar', detail: 'Classic pointed tips for a uniform shirt' },
  { id: 'shirt-spread', label: 'Spread Collar', detail: 'Wider opening between the collar tips' },
  { id: 'shirt-band', label: 'Band Collar', detail: 'Upright collar without folded tips' },
  { id: 'polo', label: 'Classic Polo', detail: 'Structured flat-knit collar with contrast tipping' },
  { id: 'mandarin', label: 'Mandarin Collar', detail: 'Sleek stand-up executive neckline' },
  { id: 'crew', label: 'Round Crew Neck', detail: 'Timeless ribbed collar for everyday comfort' },
  { id: 'vneck', label: 'V-Neck Collar', detail: 'Modern tapered neckline for hospitality & teams' },
  { id: 'zip-polo', label: 'Zip Polo', detail: 'Contemporary quarter-zip athletic corporate finish' },
];

export const BUTTON_OPTIONS: Array<{
  id: ButtonStyleId;
  label: string;
  count: number;
  color: string;
}> = [
  { id: '2-button', label: '2-Button Navy', count: 2, color: '#0B1F3A' },
  { id: '3-button', label: '3-Button Classic', count: 3, color: '#1F2937' },
  { id: 'contrast', label: 'Brand Orange Trim', count: 2, color: '#F26522' },
  { id: 'concealed', label: 'Concealed Placket', count: 0, color: '#FFFFFF' },
];

export const FABRIC_OPTIONS: Array<{ id: string; label: string; gsm: string; finish: string }> = [
  { id: 'pique-220', label: 'Cotton Pique', gsm: '220 GSM', finish: 'Honeycomb breathable weave' },
  { id: 'biowash-180', label: 'Bio-Wash Cotton', gsm: '180 GSM', finish: 'Soft anti-pilling sheen' },
  { id: 'dryfit-160', label: 'Dry-Fit Micro Poly', gsm: '160 GSM', finish: 'Moisture-wicking sports knit' },
  { id: 'pc-240', label: 'Heavy PC Blend', gsm: '240 GSM', finish: 'Colorfast corporate durability' },
  { id: 'interlock-200', label: 'Mercerized Interlock', gsm: '200 GSM', finish: 'Silky executive drape' },
];

export const SLEEVE_OPTIONS: Array<{ id: SleeveStyleId; label: string; detail: string }> = [
  { id: 'half-tipping', label: 'Half + Cuff Band', detail: 'Short sleeve with contrast tipping cuff' },
  { id: 'half', label: 'Half Sleeve', detail: 'Classic clean-hemmed short sleeve' },
  { id: 'full-rib', label: 'Full + Rib Cuff', detail: 'Long sleeve with knit ribbed cuffs' },
  { id: 'full', label: 'Full Sleeve', detail: 'Full-length tailored sleeve' },
  { id: 'sleeveless', label: 'Sleeveless', detail: 'Bound armholes with wide shoulders' },
  { id: 'raglan', label: 'Contrast Panel', detail: 'Two-tone athletic shoulder panel look' },
];

export const LABEL_OPTIONS = [
  'Woven Satin Neck Label',
  'Tagless Heat-Transfer Label',
  'Custom Branded Hangtag',
  'Wash-Care & Size Tab',
  'Individual Frosted Polybag',
];

export const LOGO_METHODS: Array<{ id: LogoMethodId; label: string; detail: string }> = [
  { id: 'embroidery', label: 'Embroidery', detail: 'Raised threaded finish, ultra durable' },
  { id: 'screen-print', label: 'Screen Print', detail: 'Vibrant opaque ink for bulk orders' },
  { id: 'dtf', label: 'DTF Print', detail: 'Crisp full-color gradients & fine detail' },
  { id: 'heat-transfer', label: 'Heat Transfer', detail: 'Sharp matte vinyl for numbers & logos' },
];

export const FIT_OPTIONS: Array<{ id: FitStyleId; label: string; detail: string }> = [
  { id: 'regular', label: 'Regular Fit', detail: 'Balanced corporate comfort cut' },
  { id: 'slim', label: 'Slim Fit', detail: 'Tailored modern tapered silhouette' },
  { id: 'relaxed', label: 'Relaxed Fit', detail: 'Generous ease for long shifts' },
  { id: 'athletic', label: 'Athletic Fit', detail: 'Structured shoulders, active taper' },
];

export type Pocket = 'none'|'left'|'right'|'double'|'pouch';
export type SeamLine = [number,number,number];
export interface TShirtConfig {
  category?: number;
  bottom?: 'pair'|'shorts'|'trousers'|'skirt';
  ageGroup?:'lower'|'higher';
  pipingColor?:string;
  uniform?:'pinafore'|'chudidhar'|'standard';
  threadColor?:string;
  sockColor?:string;
  student?: 'boy'|'girl';
  hemColor?:string;
  bottomLength?:number;
  bottomWidth?:number;
  pleats?:number;
  bottomColor?:string;
  spec?:Record<string,string>;
  pocket?: Pocket;
  pocketShape?: 'square'|'point'|'flap';
  pocketColor?: string;
  pocketScale?: number;
  cuts?: SeamLine[];
  panelColors?: string[];
  check?: 'plain'|'gingham'|'windowpane'|'tartan';
  checkSize?: number;
  checkColor?: string;
  bodyColor: string;
  sleevesColor: string;
  collarColor: string;
  cuffsColor: string;
  innerColor: string;
  collarStyle: CollarStyleId;
  sleeveStyle: SleeveStyleId;
  buttonStyle: ButtonStyleId;
  fabricId: string;
  labelType: string;
  logoMethod: LogoMethodId;
  fitStyle: FitStyleId;
}

export const DEFAULT_CONFIG: TShirtConfig = {
  bodyColor: '#F5F6F8',
  sleevesColor: '#F5F6F8',
  collarColor: '#F5F6F8',
  cuffsColor: '#F5F6F8',
  innerColor: '#F5F6F8',
  collarStyle: 'crew',
  sleeveStyle: 'half',
  buttonStyle: '2-button',
  fabricId: 'biowash-180',
  labelType: 'Woven Satin Neck Label',
  logoMethod: 'embroidery',
  fitStyle: 'regular',
};

export const COLOR_ZONES: Array<{ id: ColorZone; label: string }> = [
  { id: 'body', label: 'Body' },
  { id: 'sleeves', label: 'Sleeves' },
  { id: 'collar', label: 'Collar' },
  { id: 'cuffs', label: 'Cuffs & Trim' },
  { id: 'inner', label: 'Inner Neck' },
  { id:'bottom',label:'Bottoms' },{id:'thread',label:'Side thread'},
];
