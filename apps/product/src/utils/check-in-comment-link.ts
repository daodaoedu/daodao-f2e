export function getCheckInCommentsHref(checkInHref: string, commentId?: string) {
  const pathname = checkInHref.split(/[?#]/)[0];
  const params = new URLSearchParams({ comments: "1" });
  if (commentId) params.set("commentId", commentId);
  return `${pathname}?${params}`;
}
