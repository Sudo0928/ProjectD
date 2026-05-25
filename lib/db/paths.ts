export const userPath = (uid: string) => `users/${uid}`
export const groupPath = (groupId: string) => `groups/${groupId}`
export const dayPath = (groupId: string, date: string) => `groups/${groupId}/days/${date}`
export const photoPath = (groupId: string, date: string, userId: string) => `groups/${groupId}/days/${date}/photos/${userId}`
export const votePath = (groupId: string, date: string, userId: string, voterId: string) => `groups/${groupId}/days/${date}/photos/${userId}/votes/${voterId}`
