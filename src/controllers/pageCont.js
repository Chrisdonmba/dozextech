


module.exports = {
    get_home: async (req, res) => {

        try {

            res.render("home")
            
        } catch (error) {
            
        }

    },

    get_all: async (req, res) => {
        try {     

            res.render("all")
            
        } catch (error) {
            
        }
    }
}