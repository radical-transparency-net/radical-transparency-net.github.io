import type { LinkTarget } from '../../cartography/types';

export type LinkRefId =
  | 'rt-p01'
  | 'rt-p02'
  | 'rt-p03'
  | 'rt-p04'
  | 'rt-p05'
  | 'rt-p06'
  | 'rt-p07'
  | 'rt-p08'
  | 'rt-p09'
  | 'rt-p10'
  | 'iana-link-relations'
  | 'iana-profile-uris'
  | 'rfc-3986'
  | 'rfc-5829'
  | 'rfc-6573'
  | 'rfc-6892'
  | 'rfc-6903'
  | 'rfc-6906'
  | 'rfc-7284'
  | 'rfc-8288'
  | 'rfc-8574'
  | 'rfc-8631'
  | 'rfc-9110'
  | 'rfc-9264'
  | 'rfc-9309'
  | 'rfc-9727'
  | 'w3c-dx-prof'
  | 'w3c-dx-prof-profile'
  | 'w3c-powder-dr'
  | 'schema-has-part'
  | 'sitemaps'
  | 'oai-resourcesync'
  | 'fair-signposting';

export const linkRegistry: Record<LinkRefId, LinkTarget> = {
  'rt-p01': {
    kind: 'internal',
    to: '/patterns/rt-p01',
    label: 'RT-P01 · Profile Conformity Declarations',
    description: 'Declare explicit profile conformity using rel="profile" and dereferenceable profile metadata.',
  },
  'rt-p02': {
    kind: 'internal',
    to: '/patterns/rt-p02',
    label: 'RT-P02 · Profile Composition',
    description: 'Compose granular profiles via rel="http://schema.org/hasPart" for inherited conformance.',
  },
  'rt-p03': {
    kind: 'internal',
    to: '/patterns/rt-p03',
    label: 'RT-P03 · Content Negotiation Menu',
    description: 'Expose representation variants and anchor them back to their conceptual URI via rel="self".',
  },
  'rt-p04': {
    kind: 'internal',
    to: '/patterns/rt-p04',
    label: 'RT-P04 · No Landing Page Solution',
    description: 'Link core payloads, PIDs, and metadata descriptions symmetrically without mandatory HTML landing pages.',
  },
  'rt-p05': {
    kind: 'internal',
    to: '/patterns/rt-p05',
    label: 'RT-P05 · Subsetting API',
    description: 'Anchor API query slices back to the base endpoint (rel="collection") and dataset PID (rel="cite-as").',
  },
  'rt-p06': {
    kind: 'internal',
    to: '/patterns/rt-p06',
    label: 'RT-P06 · Hostwide Resource Discovery',
    description: 'Embed ResourceSync <rs:ln> link pointers inside sitemap.xml bootstrapped via /robots.txt.',
  },
  'rt-p07': {
    kind: 'internal',
    to: '/patterns/rt-p07',
    label: 'RT-P07 · Catalogue Assisted Resource Exposure',
    description: 'Hand over large-scale discovery from sitemap-index.xml to typed catalogs and RFC 9727 API catalogs.',
  },
  'rt-p08': {
    kind: 'internal',
    to: '/patterns/rt-p08',
    label: 'RT-P08 · Large Linkset Split-up',
    description: 'Decompose large linksets into cacheable child fragments using rel="item" and rel="collection".',
  },
  'rt-p09': {
    kind: 'internal',
    to: '/patterns/rt-p09',
    label: 'RT-P09 · Release Linking',
    description: 'Navigate conceptual series, immutable releases, and version history using RFC 5829 relations.',
  },
  'rt-p10': {
    kind: 'internal',
    to: '/patterns/rt-p10',
    label: 'RT-P10 · Detached Local Storage',
    description: 'Preserve profiles, PIDs, and licenses alongside downloaded files via *.ls.json sidecar linksets.',
  },
  'iana-link-relations': {
    kind: 'external',
    url: 'https://www.iana.org/assignments/link-relations/link-relations.xhtml',
    label: 'IANA Link Relations Registry',
    description: 'Authoritative registry of standardized web link relation types established under RFC 8288.',
  },
  'iana-profile-uris': {
    kind: 'external',
    url: 'https://www.iana.org/assignments/profile-uris/profile-uris.xhtml',
    label: 'IANA Profile URIs Registry',
    description: 'Registry of profile URIs established by RFC 7284 for application-level profile identification.',
  },
  'rfc-3986': {
    kind: 'external',
    url: 'https://www.rfc-editor.org/info/rfc3986',
    label: 'RFC 3986 · Uniform Resource Identifier (URI)',
    description: 'Generic syntax and resolution rules for Uniform Resource Identifiers across the Web.',
  },
  'rfc-5829': {
    kind: 'external',
    url: 'https://www.rfc-editor.org/info/rfc5829',
    label: 'RFC 5829 · Link Relation Types for Simple Version Navigation',
    description: 'Defines latest-version, predecessor-version, and version-history link relation types.',
  },
  'rfc-6573': {
    kind: 'external',
    url: 'https://www.rfc-editor.org/info/rfc6573',
    label: 'RFC 6573 · The Item and Collection Link Relations',
    description: 'Defines rel="item" and rel="collection" for membership between collections and member resources.',
  },
  'rfc-6892': {
    kind: 'external',
    url: 'https://www.rfc-editor.org/info/rfc6892',
    label: 'RFC 6892 · The "describes" Link Relation Type',
    description: 'Defines rel="describes" pointing from a metadata description resource to the resource it describes.',
  },
  'rfc-6903': {
    kind: 'external',
    url: 'https://www.rfc-editor.org/info/rfc6903',
    label: 'RFC 6903 · Additional Link Relation Types (type)',
    description: 'Defines rel="type" to identify the abstract semantic type of a link context.',
  },
  'rfc-6906': {
    kind: 'external',
    url: 'https://www.rfc-editor.org/info/rfc6906',
    label: 'RFC 6906 · The "profile" Link Relation Type',
    description: 'Defines rel="profile" to declare additional application constraints or conventions for a representation.',
  },
  'rfc-7284': {
    kind: 'external',
    url: 'https://www.rfc-editor.org/info/rfc7284',
    label: 'RFC 7284 · The Profile URI Registry',
    description: 'Establishes the IANA registry for profile URIs referenced in web linking and media parameters.',
  },
  'rfc-8288': {
    kind: 'external',
    url: 'https://www.rfc-editor.org/info/rfc8288',
    label: 'RFC 8288 · Web Linking',
    description: 'Core specification defining typed web links, link relations, and the HTTP Link header field.',
  },
  'rfc-8574': {
    kind: 'external',
    url: 'https://www.rfc-editor.org/info/rfc8574',
    label: 'RFC 8574 · The "cite-as" Link Relation Type',
    description: 'Defines rel="cite-as" to link a resource to its preferred persistent identifier URI for citation.',
  },
  'rfc-8631': {
    kind: 'external',
    url: 'https://www.rfc-editor.org/info/rfc8631',
    label: 'RFC 8631 · Link Relation Types for Web Services',
    description: 'Defines service-desc, service-doc, service-meta, and status link relations for API endpoints.',
  },
  'rfc-9110': {
    kind: 'external',
    url: 'https://www.rfc-editor.org/info/rfc9110',
    label: 'RFC 9110 · HTTP Semantics',
    description: 'Defines HTTP status codes (including 303 See Other), Location redirects, and content negotiation.',
  },
  'rfc-9264': {
    kind: 'external',
    url: 'https://www.rfc-editor.org/info/rfc9264',
    label: 'RFC 9264 · Linkset: Media Types and a Link Relation Type',
    description: 'Defines application/linkset, application/linkset+json, and the rel="linkset" discovery relation.',
  },
  'rfc-9309': {
    kind: 'external',
    url: 'https://www.rfc-editor.org/info/rfc9309',
    label: 'RFC 9309 · Robots Exclusion Protocol',
    description: 'Standardizes /robots.txt crawl rules and Sitemap discovery directives at origin roots.',
  },
  'rfc-9727': {
    kind: 'external',
    url: 'https://www.rfc-editor.org/info/rfc9727',
    label: 'RFC 9727 · api-catalog: A Well-Known URI and Link Relation',
    description: 'Defines /.well-known/api-catalog and rel="api-catalog" linksets to advertise an API suite.',
  },
  'w3c-dx-prof': {
    kind: 'external',
    url: 'https://www.w3.org/TR/dx-prof/',
    label: 'W3C DX-PROF · The Profiles Vocabulary',
    description: 'RDF vocabulary for describing data profiles, resource descriptors, and profile inheritance.',
  },
  'w3c-dx-prof-profile': {
    kind: 'external',
    url: 'https://www.w3.org/TR/dx-prof/#Class:Profile',
    label: 'W3C DX-PROF · prof:Profile Class',
    description: 'Canonical RDF class representing a profile specification constraining vocabularies and schemas.',
  },
  'w3c-powder-dr': {
    kind: 'external',
    url: 'https://www.w3.org/TR/powder-dr/#assoc-linking',
    label: 'W3C POWDER-DR · Associating Description Resources',
    description: 'Defines rel="describedby" to associate a resource with a formal metadata or validation description.',
  },
  'schema-has-part': {
    kind: 'external',
    url: 'https://schema.org/hasPart',
    label: 'Schema.org · schema:hasPart',
    description: 'Semantic property indicating that a composite profile includes a member profile as a part.',
  },
  sitemaps: {
    kind: 'external',
    url: 'https://www.sitemaps.org/protocol.html',
    label: 'Sitemaps XML Protocol',
    description: 'Defines sitemap.xml, sitemapindex, and <loc> elements for host-wide URL enumeration.',
  },
  'oai-resourcesync': {
    kind: 'external',
    url: 'https://www.openarchives.org/rs/1.1/resourcesync',
    label: 'OAI ResourceSync Specification (Z39.99)',
    description: 'Extends Sitemaps with <rs:ln> link elements to expose typed web links across crawled origins.',
  },
  'fair-signposting': {
    kind: 'external',
    url: 'https://signposting.org/',
    label: 'FAIR Signposting',
    description: 'Scholarly web-linking profile and SignMap convention using RFC 8288 headers and RFC 9264 linksets.',
  },
};
