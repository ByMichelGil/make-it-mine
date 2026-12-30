// Count actual routine objects across paginated GET /v1/routines responses.
// Response shape: {page, page_count, routines:[{id,...}]}. page_count is
// the number of pages, never the number of routines. Dedupe by id in case
// pages overlap while the account changes between requests.
export function countRoutines(pages){
  const ids=new Set();let anonymous=0;
  for(const page of pages||[]){
    for(const routine of (page&&page.routines)||[]){
      if(routine&&routine.id!=null)ids.add(String(routine.id));
      else anonymous++;
    }
  }
  return ids.size+anonymous;
}
