import type { StructureResolver } from 'sanity/structure';

export const editorialStructure: StructureResolver = (S) =>
  S.list()
    .title('Editorial')
    .items([
      S.listItem()
        .title('All Articles')
        .child(S.documentTypeList('post').title('All Articles').defaultOrdering([{ field: '_updatedAt', direction: 'desc' }])),
      S.listItem()
        .title('Drafts')
        .child(
          S.documentTypeList('post')
            .title('Drafts')
            .filter('_type == "post" && published != true && (!defined(editorialStatus) || editorialStatus == "draft")')
            .defaultOrdering([{ field: '_updatedAt', direction: 'desc' }]),
        ),
      S.listItem()
        .title('In Review')
        .child(
          S.documentTypeList('post')
            .title('In Review')
            .filter('_type == "post" && published != true && editorialStatus == "inReview"')
            .defaultOrdering([{ field: '_updatedAt', direction: 'desc' }]),
        ),
      S.listItem()
        .title('Approved')
        .child(
          S.documentTypeList('post')
            .title('Approved')
            .filter('_type == "post" && published != true && editorialStatus == "approved"')
            .defaultOrdering([{ field: '_updatedAt', direction: 'desc' }]),
        ),
      S.listItem()
        .title('Published')
        .child(
          S.documentTypeList('post')
            .title('Published')
            .filter('_type == "post" && published == true')
            .defaultOrdering([{ field: 'publishedAt', direction: 'desc' }]),
        ),
      S.divider(),
      S.listItem()
        .title('Categories')
        .child(S.documentTypeList('postCategory').title('Blog Categories').defaultOrdering([{ field: 'order', direction: 'asc' }])),
      S.listItem()
        .title('Authors')
        .child(S.documentTypeList('author').title('Authors').defaultOrdering([{ field: 'name', direction: 'asc' }])),
    ]);
