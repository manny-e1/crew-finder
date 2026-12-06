import FavoriteModel from '../models/favorite.mongoose.js';
import { ErrorResponse } from '../utils/errorResponse.js';

async function addToFavorites(auditionPostId, userId) {

  const fav = await FavoriteModel.findOne({
    $and: [
      {
        auditionPost: auditionPostId,
      },
      {
        user: userId,
      },
    ],
  });
  if (fav) throw new ErrorResponse("You've already favorite this", 400);
  return FavoriteModel.create({ auditionPost: auditionPostId, user: userId });
}
async function getFavorite(id, userId) {
  const favorite = await FavoriteModel.findOne({ _id: id, user: userId })
    .populate({
      path: 'auditionPost',
      populate: {
        path: 'author',
        select: 'id fullName verification role',
      },
    })
    .select('-__v -user');
  if (!favorite) throw new ErrorResponse('Favorite not found', 404);
  return favorite;
}

async function checkFavorite(auditionPostId, userId) {
  return FavoriteModel.findOne({
    $and: [{ auditionPost: auditionPostId }, { user: userId }],
  })
    .populate({
      path: 'auditionPost',
      populate: {
        path: 'author',
        select: 'id fullName verification role',
      },
    })
    .select('-__v -user');
}

async function removeFromFavorites(auditionPostId, userId) {
  return FavoriteModel.deleteOne({
    $and: [{ auditionPost: auditionPostId }, { user: userId }],
  });
}

async function getFavorites(userId) {
  return FavoriteModel.find({ user: userId })
    .populate({
      path: 'auditionPost',
      populate: {
        path: 'author',
        select: 'id fullName verification role',
      },
    })
    .select('-__v -user');
}

export {
  addToFavorites,
  getFavorite,
  removeFromFavorites,
  getFavorites,
  checkFavorite,
};
