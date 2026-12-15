// Keep the commission's label in the data; shorten it only for display.
const styles: Record<string, [string, string, string, string?]> = {
  Liberal: ['LIB', 'Liberal', '#3477df', '#96bdf6'],
  'The Greens': ['GRN', 'Greens', '#1c9e63', '#83d5aa'],
  'Australian Labor Party': ['ALP', 'Labor', '#e54953', '#f59c9f'],
  'The Nationals': ['NAT', 'Nationals', '#147675', '#4ba5a4'],
  'One Nation Victoria': ['ON', 'One Nation', '#ef8624', '#ffb877'],
  'Victorian Socialists': ['VS', 'Victorian Socialists', '#ae244b'],
  'Animal Justice Party': ['AJP', 'Animal Justice', '#9256cc'],
  'Libertarian (formerly Liberal Democrats)': ['LDP', 'Libertarian', '#cf9c0c'],
  'Family First': ['FF', 'Family First', '#af4ab3'],
  'Labour DLP': ['DLP', 'Labour DLP', '#b54130'],
  'The West Party': ['WEST', 'The West Party', '#b46040'],
  'The Republican': ['REP', 'Republican', '#7467a6'],
  'Socialist Alliance': ['SA', 'Socialist Alliance', '#ac251a'],
  'Citizens Party': ['CIT', 'Citizens Party', '#438396'],
  'Legalise Cannabis Victoria': ['LCV', 'Legalise Cannabis', '#85ac32'],
  'Free Palestine': ['FP', 'Free Palestine', '#588246'],
  'Climate Action Now': ['CAN', 'Climate Action Now', '#4a939d'],
  "I'm Voting to Avoid the Fine": ['IVAF', "I'm Voting to Avoid the Fine", '#815384'],
  'Australian Democrats': ['DEM', 'Democrats', '#bd850b'],
  'Shooters, Fishers and Farmers Party Victoria': [
    'SFF',
    'Shooters, Fishers and Farmers',
    '#736843'
  ],
  'Safety Victoria – Violent Crime Prevention': ['SV', 'Safety Victoria', '#51493b'],
  '': ['IND', 'Independent', '#808998'],
  pending: ['–', 'No leader', '#9ba4b5', '#dce1eb']
};
export function party(key: string) {
  const [code, name, colour, fill] = styles[key] ?? ['OTH', key, '#868e9f'];
  return { code, name, colour, fill: fill ?? colour };
}
