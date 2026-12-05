export class HttpError extends Error {
  constructor(status,message){super(message);this.status=status;}
}
export function errorHandler(err,req,res,next){
  if(res.headersSent) return next(err);
  let status=err.status || 500;
  let message=err.message;
  if(err.name==='ValidationError'||err.name==='CastError'){status=400;message='Invalid input: '+err.message;}
  if(err.code===11000){status=409;message='This record already exists.';}
  if(err.name==='VersionError'||err.name==='DocumentNotFoundError'){status=409;message='This notice changed. Reload and try again.';}
  if(status>=500){console.error(err);message='Server error. Please try again.';}
  res.status(status).json({message});
}
