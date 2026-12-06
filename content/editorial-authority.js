export const EDITORIAL_AUTHORITY = Object.freeze({
  site: Object.freeze({
    name: 'Maaşım.net',
    origin: 'https://maasim.net',
    organizationId: 'https://maasim.net/#organization'
  }),
  editorialTeam: Object.freeze({
    name: 'Maaşım.net Editör Ekibi',
    type: 'Organization',
    url: 'https://maasim.net/hakkimizda/'
  }),
  paths: Object.freeze({
    about: '/hakkimizda/',
    editorialPolicy: '/editoryal-politika/',
    sourcePolicy: '/kaynak-politikasi/',
    methodology: '/hesaplama-metodolojisi/',
    contact: '/iletisim/'
  })
});

export function editorialTeamSchema() {
  return Object.freeze({
    '@type': EDITORIAL_AUTHORITY.editorialTeam.type,
    name: EDITORIAL_AUTHORITY.editorialTeam.name,
    url: EDITORIAL_AUTHORITY.editorialTeam.url,
    parentOrganization: { '@id': EDITORIAL_AUTHORITY.site.organizationId }
  });
}

// No verified individual reviewer is currently appointed. Populate only with verified data.
export const EDITORIAL_REVIEWER = Object.freeze({ name: null, title: null, credential: null, profileUrl: null });

export function renderEditorialSignature() {
  const { paths, editorialTeam } = EDITORIAL_AUTHORITY;
  return `<p class="editorial-byline" data-editorial-signature="v1"><strong>Hazırlayan:</strong> <a href="${paths.about}">${editorialTeam.name}</a> · <a href="${paths.methodology}">Yöntem</a> · <a href="${paths.sourcePolicy}">Kaynak politikası</a></p>`;
}
