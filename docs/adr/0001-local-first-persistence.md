# Keep Boardstories and submissions in IndexedDB with Dexie

Assuming Onilo accepts a same-device demonstration, use Dexie to store media and metadata locally. An already loaded story can keep playing and a child can save a reading when classroom connectivity drops. Separate metadata queries from media retrieval so the teacher can browse submissions without opening every recording.

## Alternatives

In-memory storage loses work on refresh. [TanStack DB's IndexedDB collection](https://tanstack.com/db/latest/docs/collections/indexed-db-collection) loads a whole store into memory. A separate blob store could address that trade-off, but [Dexie](https://dexie.org/docs/API-Reference) already supports indexed queries and on-demand blob reads through one API.

## Consequences

Data belongs to one browser profile and origin. Storage limits and eviction apply. A different preview URL has a different database. Loading the app or a new route may still need a connection.

Keep asynchronous storage operations behind a small module. A future server could synchronize with the local store, but that requires access control, media transfers, retry and conflict policies. Revisit this decision if teachers need cross-device access.
