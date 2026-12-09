const User=require('../models/User');
const OTP=require('../models/OTP');
const bcrypt=require('bcryptjs');
const jwt=require('jsonwebtoken');
const crypto=require('crypto');
const { sendOTPEmail } = require('../utils/email');

exports.getCurrentUser = async (req, res) => {
    res.json({
        _id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        role: req.user.role
    });
};


const generateToken= (id,role)=>{
return jwt.sign({id,role},process.env.JWT_SECRET,{
    expiresIn:'7d'
    });
}





//user registration
exports.registerUser= async (req,res)=>{
    const {name,email,password}= req.body;

let userExists= await User.findOne({email});
if(userExists){
    return res.status(400).json({message:'User already exists'});
}

const salt = await bcrypt.genSalt(10);
const hashedPassword = await bcrypt.hash(password, salt);

    try{
         // Create new user
        const user= await User.create({name,email,password: hashedPassword,role:'user',isVerified:false});
const otp= Math.floor(100000 + Math.random() * 900000).toString();
await OTP.create({email,otp,action:'account_verification'});
await sendOTPEmail(email, otp,'account_verification');

res.status(201).json({
    message:'User registered successfully. Please check your email for the OTP to verify your account.'
    , email:user.email
});





    }catch(error){
        res.status(400).json({error:error.message});
    }
};

//user login
exports.loginUser= async (req,res)=>{
    const {email,password}= req.body;
    let user= await User.findOne({email});


    if(!user){
        return res.status(400).json({message:'Invalid email or password'});
    }


    const isMatch= await bcrypt.compare(password,user.password);



    if(!isMatch){
        return res.status(400).json({message:'Invalid email or password'});
    }
if(!user.isVerified && user.role==='user'){

const otp= Math.floor(100000 + Math.random() * 900000).toString();
await OTP.deleteMany({email,action:'account_verification'}); // Delete any existing OTPs for this email
await OTP.create({email,otp,action:'account_verification'});
try {
    await sendOTPEmail(email, otp, 'account_verification');
} catch (error) {
    console.error('Login verification email failed:', error.message);
    return res.status(503).json({ message: 'Unable to send the verification email. Please try again later.' });
}
return res.status(400).json({
    message: 'Account not verified. A new verification code has been sent to your email.',
    needsVerification: true
});
}
res.json({
    message:'Login successful',
    _id:user._id,
    name:user.name,
    email:user.email,
    role:user.role,
    token:generateToken(user._id,user.role)
    });



};

//verify OTP
exports.verifyOtp= async (req,res)=>{
    const {email,otp}= req.body;

    const otpRecord= await OTP.findOne({email,otp,action:'account_verification'});

    if(!otpRecord){
        return res.status(400).json({message:'Invalid or expired OTP'});
    }

   const user= await User.findOneAndUpdate({email},{isVerified:true},{new:true});
    if (!user) {
        return res.status(404).json({message:'User not found'});
    }
    await OTP.deleteMany({email,action:'account_verification'}); // Delete the OTP after successful verification

    res.json({message:'Account verified successfully. You can now log in.',
        _id:user._id,
        name:user.name,
        email:user.email,
        role:user.role,
        token:generateToken(user._id,user.role)
    });
}

exports.requestPasswordReset = async (req, res) => {
    const email = req.body.email?.trim();

    if (!email) {
        return res.status(400).json({ message: 'Email is required' });
    }

    try {
        const escapedEmail = email.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const user = await User.findOne({
            email: { $regex: `^${escapedEmail}$`, $options: 'i' }
        });
        if (user) {
            const otp = crypto.randomInt(100000, 1000000).toString();
            await OTP.deleteMany({
                email: user.email,
                action: { $in: ['password_reset', 'password_reset_verified'] }
            });
            await OTP.create({ email: user.email, otp, action: 'password_reset' });
            await sendOTPEmail(user.email, otp, 'password_reset');
        }

        return res.json({
            message: 'If an account exists for that email, a password reset code has been sent. The code expires in 5 minutes.'
        });
    } catch (error) {
        console.error('Password reset code error:', error);
        return res.status(500).json({ message: 'Unable to send a password reset code right now.' });
    }
};

exports.verifyPasswordResetOtp = async (req, res) => {
    const email = req.body.email?.trim();
    const { otp } = req.body;

    if (!email || typeof otp !== 'string' || !/^\d{6}$/.test(otp)) {
        return res.status(400).json({ message: 'Enter the email address and the 6-digit code.' });
    }

    try {
        const escapedEmail = email.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const emailQuery = { $regex: `^${escapedEmail}$`, $options: 'i' };
        const recentOtp = { $gt: new Date(Date.now() - 5 * 60 * 1000) };
        const verifiedRecord = await OTP.findOneAndUpdate(
            {
                email: emailQuery,
                otp,
                action: 'password_reset',
                createdAt: recentOtp,
                attempts: { $lt: 5 }
            },
            { action: 'password_reset_verified' },
            { new: true }
        );

        if (!verifiedRecord) {
            const failedAttempt = await OTP.findOneAndUpdate(
                {
                    email: emailQuery,
                    action: 'password_reset',
                    createdAt: recentOtp,
                    attempts: { $lt: 5 }
                },
                { $inc: { attempts: 1 } },
                { new: true }
            );
            if (failedAttempt?.attempts >= 5) {
                await OTP.deleteOne({ _id: failedAttempt._id });
            }
            return res.status(400).json({ message: 'Invalid or expired code. Request a new code and try again.' });
        }

        return res.json({ message: 'Code verified. You can now set a new password.' });
    } catch (error) {
        console.error('Password reset code verification error:', error);
        return res.status(500).json({ message: 'Unable to verify the code right now.' });
    }
};

exports.resetPassword = async (req, res) => {
    const email = req.body.email?.trim();
    const { password } = req.body;

    if (!email || typeof password !== 'string' || password.length < 8) {
        return res.status(400).json({ message: 'A verified email and a password of at least 8 characters are required.' });
    }

    try {
        const escapedEmail = email.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const verifiedRecord = await OTP.findOneAndDelete({
            email: { $regex: `^${escapedEmail}$`, $options: 'i' },
            action: 'password_reset_verified',
            createdAt: { $gt: new Date(Date.now() - 5 * 60 * 1000) }
        });

        if (!verifiedRecord) {
            return res.status(400).json({ message: 'Verify a valid reset code before changing your password.' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await User.findOneAndUpdate(
            { email: verifiedRecord.email },
            { password: hashedPassword },
            { new: true }
        );

        if (!user) {
            return res.status(400).json({ message: 'The account for this reset code could not be found.' });
        }

        return res.json({ message: 'Password reset successfully. You can now sign in.' });
    } catch (error) {
        console.error('Password reset error:', error);
        return res.status(500).json({ message: 'Unable to reset your password right now.' });
    }
};